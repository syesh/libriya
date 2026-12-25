"use client";

import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { LibraryProvider } from "@/context/LibraryContext";
import { ReaderSettingsProvider } from "@/context/ReaderSettingsContext";
import AuthModal from "@/components/AuthModal";
import ToastContainer from "@/components/ui/ToastContainer";
import MobileBottomNav from "@/components/MobileBottomNav";
import PwaRegister from "@/components/PwaRegister";

export default function Providers({ children }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <LibraryProvider>
            <ReaderSettingsProvider>
              {children}
              <MobileBottomNav />
              <AuthModal />
              <ToastContainer />
              <PwaRegister />
            </ReaderSettingsProvider>
          </LibraryProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
