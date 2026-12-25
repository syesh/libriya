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
    isAuthModalOpen,
    authModalTab,
    setAuthModalTab,
    closeAuthModal,
    login,
    register,
    signOut,
  } = useAuth();
  const { preference, setPreference } = useTheme();
  const { showToast } = useToast();

  const usernameId = useId();
  const passwordId = useId();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const resetForm = () => {
    setUsername("");
    setPassword("");
    setShowPassword(false);
    setErrorMessage(null);
  };

  const handleClose = () => {
    resetForm();
    closeAuthModal();
  };

  const handleTabSwitch = (nextTab) => {
    setAuthModalTab(nextTab);
    setErrorMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);

    const res =
      authModalTab === "register"
        ? await register(username, password)
        : await login(username, password);

    setSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.message);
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

  return (
    <Modal
      open={isAuthModalOpen}
      onClose={handleClose}
      title={
        user
          ? "Your Account"
          : authModalTab === "register"
          ? "Create Account"
          : "Sign In"
      }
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
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Your favorites, bookmarks, notes, and reading progress are saved under this account.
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-container)] py-2.5 text-xs font-bold text-white hover:opacity-90 transition-opacity"
            >
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              <span>Go to My Library</span>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-2.5 text-xs font-bold text-red-600 hover:bg-red-500/20 transition-colors"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      ) : (
        <div>
          {/* Mode Switcher */}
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor={usernameId}
                className="mb-1.5 block text-xs font-semibold text-[var(--color-ink)]"
              >
                Username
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
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. jane_austen"
                  className="w-full rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-accent-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-gold)]/20"
                />
              </div>
              {authModalTab === "register" && (
                <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                  3–24 characters: letters, numbers, or underscores.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={passwordId}
                className="mb-1.5 block text-xs font-semibold text-[var(--color-ink)]"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  id={passwordId}
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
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
                  Minimum 6 characters.
                </p>
              )}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs font-medium text-red-600"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--color-primary-container)] py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {submitting
                ? authModalTab === "register"
                  ? "Creating Account..."
                  : "Signing In..."
                : authModalTab === "register"
                ? "Create Account"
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
                Already have an account?{" "}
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
