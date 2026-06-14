import { useState, useEffect } from "react";
import { LoginForm } from "./components/LoginForm";
import { DashboardLayout } from "./components/DashboardLayout";
import { Toaster } from "./components/ui/sonner";

export default function App() {
  // Restore session from localStorage so a page refresh doesn't log the user out
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const token = localStorage.getItem("access");
    const role  = localStorage.getItem("userRole");
    return !!token && !!role;
  });

  const [userRole, setUserRole] = useState<string>(() => {
    return localStorage.getItem("userRole") ?? "";
  });

  const handleLogin = (role: string) => {
    localStorage.setItem("userRole", role);
    setUserRole(role);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("userRole");
    setIsLoggedIn(false);
    setUserRole("");
  };

  return (
    <>
      {isLoggedIn ? (
        <DashboardLayout userRole={userRole} onLogout={handleLogout} />
      ) : (
        <LoginForm onLogin={handleLogin} />
      )}
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          style: {
            fontSize: "14px",
            fontWeight: "500",
          },
        }}
      />
    </>
  );
}
