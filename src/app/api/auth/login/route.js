import { NextResponse } from "next/server";
import { authenticateUser, setSessionCookie } from "@/lib/server/auth";

export const runtime = "nodejs";
export async function POST(request) {
    try {
        const body = (await request.json());
        if (typeof body.username !== "string" || typeof body.password !== "string") {
            return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
        }
        const result = authenticateUser(body.username, body.password);
        if (result.error || !result.user) {
            return NextResponse.json({ error: result.error || "Invalid username or password." }, { status: 401 });
        }
        await setSessionCookie(result.user);
        return NextResponse.json({
            user: result.user,
            message: `Signed in as ${result.user.username}.`,
        });
    }
    catch {
        return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
}
