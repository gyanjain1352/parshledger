import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import api, { fmtINR } from "../lib/api";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import AddTransaction from "../components/AddTransaction";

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

  const filtered = items.filter(i =>
    !search || (i.notes || "").toLowerCase().includes(search.toLowerCase())
            || (i.person || "").toLowerCase().includes(search.toLowerCase())
            || i.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell onAdd={() => setOpen(true)}>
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

      <div className="mt-4 space-y-2" data-testid="ledger-history-list">
        {filtered.length === 0 && (
          <div className="text-sm text-[#52525B] py-10 text-center">No entries match.</div>
        )}
        {filtered.map(t => (
          <div key={t.id} className="bg-[#141417] border border-[#27272A] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm text-white truncate">
                {t.category} {t.person ? <span className="text-[#A1A1A8]">· {t.person}</span> : ""}
              </div>
              <div className="text-[11px] text-[#A1A1A8] truncate">
                {new Date(t.date).toLocaleString()} · {t.payment_mode.toUpperCase()} {t.notes ? `· ${t.notes}` : ""}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`font-serif-pl text-xl whitespace-nowrap ${t.type==="expense" ? "text-[#F87171]" : "text-[#34D399]"}`}>
                {t.type==="expense" ? "-" : "+"}{fmtINR(t.amount)}
              </div>
              <button onClick={()=>remove(t.id)} data-testid={`del-${t.id}`} className="p-2 rounded-full hover:bg-white/5 text-[#A1A1A8] hover:text-[#F87171]">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AddTransaction open={open} onOpenChange={setOpen} onSaved={load} />
    </AppShell>
  );
}
