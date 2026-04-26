import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";
import { Bell, LogOut, Plus, Trash2, Calendar } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { toast } from "sonner";

export default function Settings() {
  const { user, logout } = useAuth();
  const [reminders, setReminders] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", amount: "", due_date: "", type: "payment", notes: "" });

  const load = async () => { const { data } = await api.get("/reminders"); setReminders(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.title || !form.due_date) { toast.error("Title & date required"); return; }
    await api.post("/reminders", { ...form, amount: Number(form.amount||0) });
    toast.success("Reminder added");
    setOpen(false); setForm({ title:"", amount:"", due_date:"", type:"payment", notes:""}); load();
  };
  const toggle = async (r) => { await api.put(`/reminders/${r.id}`, { ...r, done: !r.done }); load(); };
  const del = async (id) => { await api.delete(`/reminders/${id}`); load(); };

  return (
    <AppShell>
      <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37] mt-4">Settings</div>
      <h1 className="font-serif-pl text-5xl mt-1 leading-none">Profile.</h1>

      <div className="glass p-5 mt-5">
        <div className="text-[10px] uppercase tracking-[0.25em] text-[#A1A1A8]">Account</div>
        <div className="font-serif-pl text-2xl mt-2">{user?.name}</div>
        <div className="text-sm text-[#A1A1A8]">{user?.email}</div>
        <Button onClick={logout} data-testid="logout-btn" variant="outline" className="mt-4 bg-transparent border-[#27272A] text-white hover:bg-white/5">
          <LogOut size={14} className="mr-2"/> Sign out
        </Button>
      </div>

      <div className="mt-7 flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.25em] text-[#D4AF37] flex items-center gap-2"><Bell size={14}/> Smart Reminders</div>
        <button onClick={()=>setOpen(true)} data-testid="add-reminder-btn" className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1"><Plus size={14}/> Add</button>
      </div>
      <div className="mt-3 space-y-2" data-testid="reminders-list">
        {reminders.length === 0 && <div className="text-sm text-[#52525B] py-6 text-center">No reminders yet.</div>}
        {reminders.map(r => (
          <div key={r.id} className={`bg-[#141417] border border-[#27272A] rounded-2xl px-4 py-3 flex items-center justify-between ${r.done ? "opacity-60" : ""}`}>
            <div className="min-w-0">
              <div className="text-sm text-white truncate">{r.title} <span className="text-[#A1A1A8] text-xs">· {r.type}</span></div>
              <div className="text-[11px] text-[#A1A1A8] flex items-center gap-1"><Calendar size={11}/> {new Date(r.due_date).toLocaleDateString()} {r.amount ? `· ₹${r.amount}` : ""}</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={()=>toggle(r)} className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded-full border ${r.done ? "border-[#34D399]/40 text-[#34D399]" : "border-[#D4AF37]/40 text-[#D4AF37]"}`}>{r.done ? "Done" : "Open"}</button>
              <button onClick={()=>del(r.id)} className="text-[#A1A1A8] hover:text-[#F87171]"><Trash2 size={14}/></button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-[11px] text-[#52525B] text-center">ParshLedger · Crafted for founders</div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="bg-[#0A0A0C] border-t border-[#27272A] rounded-t-3xl text-white max-w-md mx-auto px-5 pb-8 pt-4">
          <SheetHeader className="text-left"><SheetTitle className="font-serif-pl text-3xl">New Reminder</SheetTitle></SheetHeader>
          <div className="space-y-4 mt-5">
            <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Title</Label><Input data-testid="rem-title" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Amount ₹</Label><Input type="number" value={form.amount} onChange={e=>setForm({...form, amount:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
              <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Due</Label><Input data-testid="rem-due" type="date" value={form.due_date} onChange={e=>setForm({...form, due_date:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Type</Label>
              <div className="grid grid-cols-5 gap-2 mt-2">
                {["payment","emi","bill","rent","followup"].map(t => (
                  <button key={t} onClick={()=>setForm({...form, type:t})} className={`py-2 rounded-xl text-[10px] uppercase no-tap ${form.type===t ? "bg-[#D4AF37] text-black" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"}`}>{t}</button>
                ))}
              </div>
            </div>
            <Button data-testid="rem-save" onClick={save} className="w-full h-12 rounded-2xl text-black font-semibold" style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}>Save Reminder</Button>
          </div>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
