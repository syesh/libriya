"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Laptop,
  Lock,
  LogOut,
  Mail,
  Moon,
  Sun,
  User,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";

export default function AuthModal() {
  const {
    user,
    supabaseReady,
    isAuthModalOpen,
    authModalTab,
    setAuthModalTab,
    closeAuthModal,
    login,
    register,
    resetPassword,
    signOut,
  } = useAuth();
  const { preference, setPreference } = useTheme();
  const { showToast } = useToast();

  const usernameId = useId();
  const emailId = useId();
  const passwordId = useId();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);

  const resetForm = () => {
    setUsername("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleClose = () => {
    resetForm();
    closeAuthModal();
  };

  const handleTabSwitch = (nextTab) => {
    setAuthModalTab(nextTab);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    if (authModalTab === "reset") {
      const res = await resetPassword(email);
      setSubmitting(false);
      if (!res.success) {
        setErrorMessage(res.message);
        return;
      }
      setInfoMessage(res.message);
      return;
    }

    const res =
      authModalTab === "register"
        ? await register(email, password, username)
        : await login(email, password);

    setSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.message);
      return;
    }

    if (res.requiresConfirmation) {
      setInfoMessage(res.message);
      setPassword("");
      return;
    }

    showToast(res.message, "success");
    resetForm();
    closeAuthModal();
  };

  const handleSignOut = async () => {
    await signOut();
    showToast("Signed out successfully.", "info");
  };

  const modalTitle = user
    ? "Your Account"
    : authModalTab === "register"
    ? "Create Account"
    : authModalTab === "reset"
    ? "Reset Password"
    : "Sign In";

  return (
    <Modal
      open={isAuthModalOpen}
      onClose={handleClose}
      title={modalTitle}
      maxWidthClass="max-w-sm"
    >
      {user ? (
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-lg font-bold text-white shadow-sm">
            {user.username.charAt(0).toUpperCase()}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Signed In</span>
          </div>

          <p className="mt-2 font-serif text-base font-bold text-[var(--color-ink)]">
            @{user.username}
          </p>
          {user.email && (
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              {user.email}
            </p>
          )}
          <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
            Your shelf, margin notes, and reading progress are saved under this
            account.
          </p>

          {/* 3-State App Appearance Control */}
          <div className="mt-5 rounded-xl border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] p-3 text-left">
            <span className="mb-2 block text-[11px] font-semibold text-[var(--color-ink-muted)]">
              App Appearance
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "system", label: "System", Icon: Laptop },
                { id: "light", label: "Light", Icon: Sun },
                { id: "dark", label: "Dark", Icon: Moon },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={preference === id}
                  onClick={() => setPreference(id)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                    preference === id
                      ? "bg-[var(--color-primary-container)] text-white shadow-xs"
                      : "bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <Link
              href="/library"
              onClick={handleClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-container)] py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
            >
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              <span>Go to My Shelf</span>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-2.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500/20"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      ) : (
        <div>
          {!supabaseReady && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-[var(--color-ink)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent-gold)]"
                aria-hidden="true"
              />
              <span>
                Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable account
                sign-in.
              </span>
            </div>
          )}

          {/* Mode Switcher */}
          {authModalTab !== "reset" && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--color-paper-container)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authModalTab === "login"}
                onClick={() => handleTabSwitch("login")}
                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                  authModalTab === "login"
                    ? "bg-[var(--color-surface)] text-[var(--color-primary-scholarly)] shadow-xs"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authModalTab === "register"}
                onClick={() => handleTabSwitch("register")}
                className={`rounded-lg py-2 text-xs font-bold transition-all ${
                  authModalTab === "register"
                    ? "bg-[var(--color-surface)] text-[var(--color-primary-scholarly)] shadow-xs"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {authModalTab === "register" && (
              <div>
                <label
                  htmlFor={usernameId}
                  className="mb-1.5 block text-xs font-semibold text-[var(--color-ink)]"
                >
                  Display Name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id={usernameId}
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[a-zA-Z0-9_]{3,24}"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. jane_austen"
                    className="w-full rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-accent-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-gold)]/20"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                  3–24 characters: letters, numbers, or underscores.
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor={emailId}
                className="mb-1.5 block text-xs font-semibold text-[var(--color-ink)]"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  id={emailId}
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-accent-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-gold)]/20"
                />
              </div>
            </div>

            {authModalTab !== "reset" && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor={passwordId}
                    className="block text-xs font-semibold text-[var(--color-ink)]"
                  >
                    Password
                  </label>
                  {authModalTab === "login" && (
                    <button
                      type="button"
                      onClick={() => handleTabSwitch("reset")}
                      className="text-[11px] font-semibold text-[var(--color-accent-gold)] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id={passwordId}
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={authModalTab === "register" ? 8 : 6}
                    maxLength={128}
                    autoComplete={
                      authModalTab === "register"
                        ? "new-password"
                        : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-2.5 pl-9 pr-10 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-accent-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-gold)]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {authModalTab === "register" && (
                  <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                    Minimum 8 characters with at least one letter and one number.
                  </p>
                )}
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs font-medium text-red-600"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{infoMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !supabaseReady}
              className="w-full rounded-xl bg-[var(--color-primary-container)] py-2.5 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting
                ? authModalTab === "register"
                  ? "Creating Account..."
                  : authModalTab === "reset"
                  ? "Sending Reset Link..."
                  : "Signing In..."
                : authModalTab === "register"
                ? "Create Account"
                : authModalTab === "reset"
                ? "Send Reset Link"
                : "Sign In"}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-[var(--color-ink-muted)]">
            {authModalTab === "login" ? (
              <>
                New to Libriya?{" "}
                <button
                  type="button"
                  onClick={() => handleTabSwitch("register")}
                  className="font-semibold text-[var(--color-secondary-blue)] hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Remembered your account?{" "}
                <button
                  type="button"
                  onClick={() => handleTabSwitch("login")}
                  className="font-semibold text-[var(--color-secondary-blue)] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      )}
    </Modal>
  );
}
