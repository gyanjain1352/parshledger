import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Voice from "./pages/Voice";
import Ledger from "./pages/Ledger";
import Reports from "./pages/Reports";
import Advances from "./pages/Advances";
import Settings from "./pages/Settings";

const Protected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0A0C] text-[#D4AF37]">
      <div className="font-serif-pl text-3xl shimmer-gold">ParshLedger</div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const PublicOnly = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#141417", border: "1px solid #27272A", color: "#fff" } }} />
          <Routes>
            <Route path="/login" element={<PublicOnly><Login/></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register/></PublicOnly>} />
            <Route path="/" element={<Protected><Dashboard/></Protected>} />
            <Route path="/voice" element={<Protected><Voice/></Protected>} />
            <Route path="/ledger" element={<Protected><Ledger/></Protected>} />
            <Route path="/reports" element={<Protected><Reports/></Protected>} />
            <Route path="/advances" element={<Protected><Advances/></Protected>} />
            <Route path="/settings" element={<Protected><Settings/></Protected>} />
            <Route path="*" element={<Navigate to="/" replace/>} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}

export default App;
