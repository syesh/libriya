import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cookies } from "next/headers";
export const SESSION_COOKIE_NAME = "libriya_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;
// Vercel serverless functions have a read-only /var/task filesystem; use /tmp there.
const DATA_DIR = process.env.VERCEL
    ? path.join(os.tmpdir(), "libriya-data")
    : path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SECRET_FILE = path.join(DATA_DIR, "session.secret");
let cachedUsers = null;
let cachedSecret = null;
let warnedMissingSecret = false;
function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
}
function getSigningSecret() {
    if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32) {
        return process.env.AUTH_SECRET;
    }
    if (process.env.VERCEL && !warnedMissingSecret) {
        warnedMissingSecret = true;
        console.warn("[Libriya Auth] AUTH_SECRET env var (>=32 chars) is not set on Vercel. Sessions may not persist across serverless instances.");
    }
    if (cachedSecret)
        return cachedSecret;
    try {
        ensureDataDir();
        if (fs.existsSync(SECRET_FILE)) {
            cachedSecret = fs.readFileSync(SECRET_FILE, "utf8").trim();
            if (cachedSecret.length >= 32)
                return cachedSecret;
        }
        const generated = crypto.randomBytes(32).toString("hex");
        fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
        cachedSecret = generated;
        return generated;
    }
    catch {
        cachedSecret = crypto.randomBytes(32).toString("hex");
        return cachedSecret;
    }
}
function loadUsers() {
    if (cachedUsers)
        return cachedUsers;
    try {
        if (!fs.existsSync(USERS_FILE)) {
            cachedUsers = [];
            return cachedUsers;
        }
        const raw = fs.readFileSync(USERS_FILE, "utf8");
        const parsed = JSON.parse(raw);
        cachedUsers = Array.isArray(parsed) ? parsed : [];
        return cachedUsers;
    }
    catch {
        cachedUsers = [];
        return cachedUsers;
    }
}
function saveUsers(users) {
    ensureDataDir();
    cachedUsers = users;
    const tempPath = `${USERS_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(users, null, 2), { mode: 0o600 });
    fs.renameSync(tempPath, USERS_FILE);
}
export function validateUsername(username) {
    const trimmed = username.trim();
    if (!USERNAME_REGEX.test(trimmed)) {
        return "Username must be 3–24 characters using letters, numbers, or underscores.";
    }
    return null;
}
export function validatePassword(password) {
    if (typeof password !== "string" || password.length < 6) {
        return "Password must be at least 6 characters long.";
    }
    if (password.length > 128) {
        return "Password must be 128 characters or fewer.";
    }
    return null;
}
export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${derived}`;
}
export function verifyPassword(password, storedHash) {
    const parts = storedHash.split(":");
    if (parts.length !== 2)
        return false;
    const [salt, keyHex] = parts;
    if (!salt || !keyHex)
        return false;
    const keyBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length)
        return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
}
function base64UrlEncode(input) {
    return Buffer.from(input)
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
}
function base64UrlDecode(input) {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}
export function createSessionToken(user) {
    const payload = {
        sub: user.id,
        username: user.username,
        exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
    };
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const signature = crypto
        .createHmac("sha256", getSigningSecret())
        .update(encodedPayload)
        .digest();
    return `${encodedPayload}.${base64UrlEncode(signature)}`;
}
export function verifySessionToken(token) {
    const parts = token.split(".");
    if (parts.length !== 2)
        return null;
    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig)
        return null;
    const expectedSig = base64UrlEncode(crypto
        .createHmac("sha256", getSigningSecret())
        .update(encodedPayload)
        .digest());
    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return null;
    }
    try {
        const payload = JSON.parse(base64UrlDecode(encodedPayload));
        if (!payload ||
            typeof payload.sub !== "string" ||
            typeof payload.username !== "string" ||
            typeof payload.exp !== "number") {
            return null;
        }
        if (payload.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return payload;
    }
    catch {
        return null;
    }
}
export function registerUser(username, password) {
    const usernameErr = validateUsername(username);
    if (usernameErr)
        return { error: usernameErr };
    const passwordErr = validatePassword(password);
    if (passwordErr)
        return { error: passwordErr };
    const trimmed = username.trim();
    const lower = trimmed.toLowerCase();
    const users = loadUsers();
    if (users.some((u) => u.usernameLower === lower)) {
        return { error: "That username is already taken. Try signing in instead." };
    }
    const record = {
        id: `usr_${crypto.randomUUID()}`,
        username: trimmed,
        usernameLower: lower,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
    };
    saveUsers([...users, record]);
    return { user: { id: record.id, username: record.username } };
}
export function authenticateUser(username, password) {
    const trimmed = username.trim();
    if (!trimmed || !password) {
        return { error: "Please enter both your username and password." };
    }
    const lower = trimmed.toLowerCase();
    const users = loadUsers();
    const found = users.find((u) => u.usernameLower === lower);
    // Constant-time check even when user is not found to avoid timing leaks
    if (!found) {
        hashPassword(password);
        return { error: "Invalid username or password." };
    }
    if (!verifyPassword(password, found.passwordHash)) {
        return { error: "Invalid username or password." };
    }
    return { user: { id: found.id, username: found.username } };
}
export async function setSessionCookie(user) {
    const token = createSessionToken(user);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
    });
}
export async function clearSessionCookie() {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
    });
}
export async function getSessionUser() {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token)
        return null;
    const payload = verifySessionToken(token);
    if (!payload)
        return null;
    return { id: payload.sub, username: payload.username };
}
