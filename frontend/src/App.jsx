import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Account from "./pages/Account";
import Chat from "./pages/Chat";
import "./styles/chat.css";

export default function App() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <main className="auth-wrapper" role="status">
        Connecting to Pulse…
      </main>
    );
  return (
    <Routes>
      <Route path="/" element={user ? <Chat /> : <Navigate to="/login" replace />} />
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Account key="login" />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Account key="register" creating />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
