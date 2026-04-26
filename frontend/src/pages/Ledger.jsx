import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import api, { fmtINR } from "../lib/api";
import { toast } from "sonner";
import AddTransaction from "../components/AddTransaction";
import SwipeRow from "../components/SwipeRow";
import PullToRefresh from "../components/PullToRefresh";

const PERIODS = [
  { v: "", label: "All" },
  { v: "today", label: "Today" },
  { v: "week", label: "Week" },
  { v: "month", label: "Month" },
];

export default function Ledger() {
  const [items, setItems] = useState([]);
  const [period, setPeriod] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null); // {id, prefill}
  const [search, setSearch] = useState("");

  const load = async () => {
    const params = {};
    if (period) params.period = period;
    if (type) params.type = type;
    const { data } = await api.get("/transactions", { params });
    setItems(data);
  };
  useEffect(() => { load(); }, [period, type]);

  const remove = async (id) => {
    await api.delete(`/transactions/${id}`);
    toast.success("Deleted");
    load();
  };
  const startEdit = (t) => {
    setEditing({ id: t.id, prefill: { type: t.type, amount: t.amount, category: t.category, payment_mode: t.payment_mode, person: t.person, notes: t.notes } });
    setOpen(true);
  };

  const filtered = items.filter(i =>
    !search || (i.notes || "").toLowerCase().includes(search.toLowerCase())
            || (i.person || "").toLowerCase().includes(search.toLowerCase())
            || i.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell onAdd={() => { setEditing(null); setOpen(true); }}>
      <PullToRefresh onRefresh={load} testid="ledger-ptr">
        <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37] mt-4">Ledger</div>
        <h1 className="font-serif-pl text-5xl mt-1 leading-none">Every <span className="italic">entry.</span></h1>

        <div className="flex gap-2 mt-5 overflow-x-auto pb-1">
          {PERIODS.map(p => (
            <button
              key={p.v}
              data-testid={`filter-period-${p.v || 'all'}`}
              onClick={()=>setPeriod(p.v)}
              className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap no-tap ${period===p.v ? "bg-[#D4AF37] text-black" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"}`}
            >{p.label}</button>
          ))}
          <div className="w-2"/>
          {["", "expense", "income", "advance", "transfer"].map(t => (
            <button key={t||"all-type"} onClick={()=>setType(t)} className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap no-tap ${type===t ? "bg-white text-black" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"}`}>{t || "All"}</button>
          ))}
        </div>

        <input
          value={search} onChange={e=>setSearch(e.target.value)}
          placeholder="Search by category, person, note"
          data-testid="ledger-search"
          className="mt-3 w-full bg-[#141417] border border-[#27272A] rounded-2xl px-4 py-3 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37]"
        />

        <div className="mt-1 text-[10px] text-[#52525B] tracking-wider px-1">Swipe a row →  edit · ←  delete</div>

        <div className="mt-3 space-y-2" data-testid="ledger-history-list">
          {filtered.length === 0 && (
            <div className="text-sm text-[#52525B] py-10 text-center">No entries match.</div>
          )}
          {filtered.map(t => (
            <SwipeRow
              key={t.id}
              testid={`row-${t.id}`}
              onDelete={() => remove(t.id)}
              onEdit={() => startEdit(t)}
            >
              <div className="bg-[#141417] border border-[#27272A] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm text-white truncate">
                    {t.category} {t.person ? <span className="text-[#A1A1A8]">· {t.person}</span> : ""}
                  </div>
                  <div className="text-[11px] text-[#A1A1A8] truncate">
                    {new Date(t.date).toLocaleString()} · {t.payment_mode.toUpperCase()} {t.notes ? `· ${t.notes}` : ""}
                  </div>
                </div>
                <div className={`font-serif-pl text-xl whitespace-nowrap ${t.type==="expense" ? "text-[#F87171]" : "text-[#34D399]"}`}>
                  {t.type==="expense" ? "-" : "+"}{fmtINR(t.amount)}
                </div>
              </div>
            </SwipeRow>
          ))}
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
