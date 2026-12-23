"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { AlertCircle, BookmarkCheck, CheckCircle2, Eye, EyeOff, Lock, LogOut, User, } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
export default function AuthModal() {
    const { user, isAuthModalOpen, authModalTab, setAuthModalTab, closeAuthModal, login, register, signOut, } = useAuth();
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
        if (submitting)
            return;
        setSubmitting(true);
        setErrorMessage(null);
        const res = authModalTab === "register"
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
    return (<Modal open={isAuthModalOpen} onClose={handleClose} title={user
            ? "Your Account"
            : authModalTab === "register"
                ? "Create Account"
                : "Sign In"} maxWidthClass="max-w-sm">
      {user ? (<div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-lg font-bold text-white shadow-sm">
            {user.username.charAt(0).toUpperCase()}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true"/>
            <span>Signed In</span>
          </div>

          <p className="mt-2 font-serif text-base font-bold text-gray-900">
            @{user.username}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Your favorites and reading progress are saved under this account.
          </p>

          <div className="mt-5 space-y-2.5">
            <Link href="/library" onClick={handleClose} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-scholarly)] py-2.5 text-xs font-bold text-white hover:bg-[#0c233c] transition-colors">
              <BookmarkCheck className="h-4 w-4" aria-hidden="true"/>
              <span>Go to My Library</span>
            </Link>

            <button type="button" onClick={handleSignOut} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 transition-colors">
              <LogOut className="h-4 w-4" aria-hidden="true"/>
              <span>Sign Out</span>
            </button>
          </div>
        </div>) : (<div>
          {/* Mode Switcher */}
          <div role="tablist" aria-label="Authentication mode" className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--color-paper-container)] p-1">
            <button type="button" role="tab" aria-selected={authModalTab === "login"} onClick={() => handleTabSwitch("login")} className={`rounded-lg py-2 text-xs font-bold transition-all ${authModalTab === "login"
                ? "bg-white text-[var(--color-primary-scholarly)] shadow-xs"
                : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"}`}>
              Sign In
            </button>
            <button type="button" role="tab" aria-selected={authModalTab === "register"} onClick={() => handleTabSwitch("register")} className={`rounded-lg py-2 text-xs font-bold transition-all ${authModalTab === "register"
                ? "bg-white text-[var(--color-primary-scholarly)] shadow-xs"
                : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"}`}>
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor={usernameId} className="mb-1.5 block text-xs font-semibold text-gray-700">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true"/>
                <input id={usernameId} type="text" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]{3,24}" autoComplete="username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. jane_austen" className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[var(--color-primary-container)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary-container)]"/>
              </div>
              {authModalTab === "register" && (<p className="mt-1 text-[11px] text-gray-500">
                  3–24 characters: letters, numbers, or underscores.
                </p>)}
            </div>

            <div>
              <label htmlFor={passwordId} className="mb-1.5 block text-xs font-semibold text-gray-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true"/>
                <input id={passwordId} type={showPassword ? "text" : "password"} required minLength={6} maxLength={128} autoComplete={authModalTab === "register"
                ? "new-password"
                : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-10 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[var(--color-primary-container)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary-container)]"/>
                <button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700">
                  {showPassword ? (<EyeOff className="h-4 w-4" aria-hidden="true"/>) : (<Eye className="h-4 w-4" aria-hidden="true"/>)}
                </button>
              </div>
              {authModalTab === "register" && (<p className="mt-1 text-[11px] text-gray-500">
                  Minimum 6 characters.
                </p>)}
            </div>

            {errorMessage && (<div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true"/>
                <span>{errorMessage}</span>
              </div>)}

            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[var(--color-primary-scholarly)] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0c233c] transition-colors disabled:opacity-50">
              {submitting
                ? authModalTab === "register"
                    ? "Creating Account..."
                    : "Signing In..."
                : authModalTab === "register"
                    ? "Create Account"
                    : "Sign In"}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-gray-500">
            {authModalTab === "login" ? (<>
                New to Libriya?{" "}
                <button type="button" onClick={() => handleTabSwitch("register")} className="font-semibold text-[var(--color-secondary-blue)] hover:underline">
                  Create an account
                </button>
              </>) : (<>
                Already have an account?{" "}
                <button type="button" onClick={() => handleTabSwitch("login")} className="font-semibold text-[var(--color-secondary-blue)] hover:underline">
                  Sign in
                </button>
              </>)}
          </p>
        </div>)}
    </Modal>);
}
