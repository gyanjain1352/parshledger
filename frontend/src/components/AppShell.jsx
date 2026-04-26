import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, ListOrdered, BarChart3, Wallet, Settings, Plus, Mic } from "lucide-react";

const navs = [
  { to: "/", label: "Home", icon: LayoutDashboard, end: true, testid: "nav-home" },
  { to: "/ledger", label: "Ledger", icon: ListOrdered, testid: "nav-ledger" },
  { to: "/reports", label: "Reports", icon: BarChart3, testid: "nav-reports" },
  { to: "/advances", label: "Clients", icon: Wallet, testid: "nav-advances" },
  { to: "/settings", label: "Settings", icon: Settings, testid: "nav-settings" },
];

export const AppShell = ({ children, onAdd, onVoice }) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen w-full text-white" style={{ background: "radial-gradient(1200px 600px at 50% -200px, rgba(212,175,55,0.10), transparent 50%), #0A0A0C" }}>
      <main className="max-w-md mx-auto pb-32 pt-4 px-4">
        {children}
      </main>

      {/* Floating Voice + Add */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3">
        <button
          data-testid="voice-entry-btn"
          onClick={() => onVoice ? onVoice() : navigate("/voice")}
          className="w-12 h-12 rounded-full bg-[#141417] border border-[#27272A] flex items-center justify-center text-[#D4AF37] hover:scale-105 active:scale-95 transition-transform shadow-lg no-tap"
          aria-label="Voice entry"
        >
          <Mic size={20} strokeWidth={1.6} />
        </button>
        <button
          data-testid="add-transaction-fab"
          onClick={() => onAdd ? onAdd() : navigate("/?add=1")}
          className="w-16 h-16 rounded-full text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform no-tap"
          style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)", boxShadow: "0 0 28px rgba(212,175,55,0.45)" }}
          aria-label="Add transaction"
        >
          <Plus size={28} strokeWidth={2.2} />
        </button>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30">
        <div className="mx-3 mb-3 glass rounded-2xl px-2 py-2 flex justify-between items-center">
          {navs.map(({ to, label, icon: Icon, end, testid }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              data-testid={testid}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center py-2 text-[10px] uppercase tracking-wider no-tap ${isActive ? "nav-active" : "text-[#A1A1A8] hover:text-white"}`
              }
            >
              <Icon size={20} strokeWidth={1.5} />
              <span className="mt-1">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default AppShell;
