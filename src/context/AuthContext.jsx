"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getCurrentUser,
  loginWithEmail,
  normalizeSupabaseUser,
  registerWithEmail,
  sendPasswordResetEmail,
  signOutUser,
} from "@/lib/storage";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const supabaseReady = isSupabaseConfigured();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState("login");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    getCurrentUser().then((loadedUser) => {
      if (active) {
        setUser(loadedUser);
        setLoading(false);
      }
    });

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ? normalizeSupabaseUser(session.user) : null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback((tab = "login") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const login = useCallback(async (email, password) => {
    const result = await loginWithEmail(email, password);
    if (result.success && result.user) {
      setUser(result.user);
    }
    return { success: result.success, message: result.message };
  }, []);

  const register = useCallback(async (email, password, username) => {
    const result = await registerWithEmail(email, password, username);
    if (result.success && result.user) {
      setUser(result.user);
    }
    return {
      success: result.success,
      requiresConfirmation: Boolean(result.requiresConfirmation),
      message: result.message,
    };
  }, []);

  const resetPassword = useCallback(async (email) => {
    return sendPasswordResetEmail(email);
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setIsAuthModalOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      supabaseReady,
      isAuthModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
      setAuthModalTab,
      login,
      register,
      resetPassword,
      signOut,
    }),
    [
      user,
      loading,
      supabaseReady,
      isAuthModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      resetPassword,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
