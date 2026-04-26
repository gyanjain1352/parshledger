import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { fmtINR } from "../lib/api";
import AppShell from "../components/AppShell";
import AddTransaction from "../components/AddTransaction";
import SwipeRow from "../components/SwipeRow";
import PullToRefresh from "../components/PullToRefresh";
import { Logo } from "../components/Logo";
import { ArrowDownRight, ArrowUpRight, Wallet, Banknote, Landmark, CreditCard, ChevronRight } from "lucide-react";

const Pill = ({ label }) => (
  <div className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37]">{label}</div>
);

const SmallCard = ({ title, value, icon: Icon, tone = "neutral" }) => (
  <div className="glass glass-hover p-5">
    <div className="flex items-center justify-between">
      <Pill label={title} />
      <Icon size={16} className={tone === "up" ? "text-[#34D399]" : tone === "down" ? "text-[#F87171]" : "text-[#A1A1A8]"} strokeWidth={1.6} />
    </div>
    <div className="font-serif-pl text-3xl mt-3 text-white" data-testid={`card-${title.toLowerCase().replace(/ /g,'-')}`}>{fmtINR(value)}</div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recent, setRecent] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();

  const load = async () => {
    const [s, r] = await Promise.all([
      api.get("/dashboard/summary"),
      api.get("/transactions", { params: { limit: 6 } }),
    ]);
    setData(s.data); setRecent(r.data);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (params.get("add") === "1") { setOpen(true); params.delete("add"); setParams(params); }
  }, [params]); // eslint-disable-line

  return (
    <AppShell onAdd={() => { setEditing(null); setOpen(true); }}>
      <PullToRefresh onRefresh={load} testid="dashboard-ptr">
      <div className="flex items-center justify-between mt-2 mb-4 fade-in-up">
        <Logo />
      </div>

      <div className="fade-in-up">
        <Pill label={`Hello, ${user?.name?.split(" ")[0] || "Founder"}`} />
        <div className="mt-1 text-[#A1A1A8] text-sm">Total balance</div>
        <div className="font-serif-pl text-6xl mt-1 text-white" data-testid="dashboard-total-balance">
          {data ? fmtINR(data.total_balance) : "₹—"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <SmallCard title="Today Spent" value={data?.today_spent} icon={ArrowDownRight} tone="down" />
        <SmallCard title="Today Received" value={data?.today_received} icon={ArrowUpRight} tone="up" />
        <SmallCard title="Month Expense" value={data?.month_expense} icon={ArrowDownRight} tone="down" />
        <SmallCard title="Month Income" value={data?.month_income} icon={ArrowUpRight} tone="up" />
      </div>

      <div className="glass mt-4 p-5">
        <div className="flex items-center justify-between">
          <Pill label="Pending Receivables" />
          <Wallet size={16} className="text-[#D4AF37]" strokeWidth={1.6} />
        </div>
        <div className="font-serif-pl text-3xl mt-2 text-white" data-testid="card-pending">
          {data ? fmtINR(data.pending_receivables) : "—"}
        </div>
        <div className="text-xs text-[#A1A1A8] mt-1">Across all open client advances</div>
      </div>

      {/* Wallet split */}
      <div className="mt-6">
        <Pill label="Wallets" />
        <div className="grid grid-cols-2 gap-3 mt-3">
          {[
            { k: "cash", icon: Banknote, label: "Cash" },
            { k: "upi", icon: CreditCard, label: "UPI" },
            { k: "bank", icon: Landmark, label: "Bank" },
            { k: "card", icon: CreditCard, label: "Card" },
          ].map(({ k, icon: Icon, label }) => (
            <div key={k} className="bg-[#141417] border border-[#27272A] rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.25em] text-[#A1A1A8]">{label}</div>
                <div className="font-serif-pl text-xl mt-1 text-white" data-testid={`wallet-${k}`}>
                  {data ? fmtINR(data.balances?.[k] || 0) : "—"}
                </div>
              </div>
              <Icon size={20} className="text-[#D4AF37]" strokeWidth={1.5} />
            </div>
          ))}
        </div>
      </div>

      {/* Recent */}
      <div className="mt-7">
        <div className="flex items-center justify-between">
          <Pill label="Recent activity" />
          <button onClick={()=>nav("/ledger")} className="text-xs text-[#A1A1A8] hover:text-white flex items-center gap-1" data-testid="see-all-btn">
            See all <ChevronRight size={14} />
          </button>
        </div>
        <div className="mt-3 space-y-2" data-testid="recent-list">
          {recent.length === 0 && (
            <div className="text-sm text-[#52525B] py-8 text-center">No entries yet. Tap + to begin.</div>
          )}
          {recent.map(t => (
            <SwipeRow
              key={t.id}
              testid={`recent-row-${t.id}`}
              onDelete={async () => { await api.delete(`/transactions/${t.id}`); load(); }}
              onEdit={() => { setEditing({ id: t.id, prefill: { type: t.type, amount: t.amount, category: t.category, payment_mode: t.payment_mode, person: t.person, notes: t.notes } }); setOpen(true); }}
            >
              <div className="bg-[#141417] border border-[#27272A] rounded-2xl px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm text-white">{t.category} {t.person ? `· ${t.person}` : ""}</div>
                  <div className="text-[11px] text-[#A1A1A8]">{new Date(t.date).toLocaleDateString()} · {t.payment_mode.toUpperCase()}</div>
                </div>
                <div className={`font-serif-pl text-xl ${t.type==="expense" ? "text-[#F87171]" : "text-[#34D399]"}`}>
                  {t.type==="expense" ? "-" : "+"}{fmtINR(t.amount)}
                </div>
              </div>
            </SwipeRow>
          ))}
        </div>
      </div>

      </PullToRefresh>
      <AddTransaction
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        prefill={editing?.prefill}
        editId={editing?.id}
        onSaved={load}
      />
    </AppShell>
  );
}
