import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import api, { fmtINR } from "../lib/api";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const STATUS = ["pending", "partial", "cleared"];

export default function Advances() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ client_name:"", project_name:"", total_amount:"", advance_received:"", due_date:"", status:"pending", notes:"" });

  const load = async () => { const { data } = await api.get("/advances"); setItems(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.client_name || !form.total_amount) { toast.error("Client and total amount required"); return; }
    await api.post("/advances", {
      client_name: form.client_name, project_name: form.project_name,
      total_amount: Number(form.total_amount), advance_received: Number(form.advance_received||0),
      due_date: form.due_date || null, status: form.status, notes: form.notes,
    });
    toast.success("Client added");
    setOpen(false);
    setForm({ client_name:"", project_name:"", total_amount:"", advance_received:"", due_date:"", status:"pending", notes:"" });
    load();
  };
  const remove = async (id) => { await api.delete(`/advances/${id}`); toast.success("Removed"); load(); };

  return (
    <AppShell onAdd={() => setOpen(true)}>
      <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37] mt-4">Client Advances</div>
      <h1 className="font-serif-pl text-5xl mt-1 leading-none">Receivables.</h1>

      <Button onClick={()=>setOpen(true)} data-testid="add-advance-btn" className="mt-5 w-full h-11 rounded-2xl text-black font-semibold" style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}>
        <Plus size={16} className="mr-2"/> New Client / Project
      </Button>

      <div className="mt-5 space-y-3" data-testid="advances-list">
        {items.length === 0 && <div className="text-sm text-[#52525B] py-10 text-center">No client advances yet.</div>}
        {items.map(a => {
          const remaining = Math.max(0, a.total_amount - (a.advance_received||0));
          const pct = a.total_amount > 0 ? Math.min(100, ((a.advance_received||0)/a.total_amount)*100) : 0;
          return (
            <div key={a.id} className="glass p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-serif-pl text-2xl text-white">{a.client_name}</div>
                  {a.project_name && <div className="text-xs text-[#A1A1A8] mt-1">{a.project_name}</div>}
                </div>
                <span className={`text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded-full border ${a.status==='cleared' ? 'border-[#34D399]/40 text-[#34D399]' : a.status==='partial' ? 'border-[#D4AF37]/40 text-[#D4AF37]' : 'border-[#F87171]/40 text-[#F87171]'}`}>{a.status}</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div><div className="text-[#A1A1A8]">Total</div><div className="text-white">{fmtINR(a.total_amount)}</div></div>
                <div><div className="text-[#A1A1A8]">Received</div><div className="text-[#34D399]">{fmtINR(a.advance_received||0)}</div></div>
                <div><div className="text-[#A1A1A8]">Pending</div><div className="text-[#F87171]">{fmtINR(remaining)}</div></div>
              </div>
              <div className="mt-3 h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg,#F5D061,#D4AF37)" }}/>
              </div>
              <div className="flex justify-between items-center mt-3">
                <div className="text-[11px] text-[#A1A1A8]">{a.due_date ? `Due ${new Date(a.due_date).toLocaleDateString()}` : ""}</div>
                <button onClick={()=>remove(a.id)} className="text-[#A1A1A8] hover:text-[#F87171] p-1.5"><Trash2 size={14}/></button>
              </div>
            </div>
          );
        })}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="bg-[#0A0A0C] border-t border-[#27272A] rounded-t-3xl text-white max-w-md mx-auto px-5 pb-8 pt-4 max-h-[90vh] overflow-y-auto">
          <SheetHeader className="text-left">
            <SheetTitle className="font-serif-pl text-3xl text-white">Add Client</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 mt-5">
            <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Client name</Label><Input data-testid="adv-client" value={form.client_name} onChange={e=>setForm({...form, client_name:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
            <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Project</Label><Input value={form.project_name} onChange={e=>setForm({...form, project_name:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Total ₹</Label><Input data-testid="adv-total" type="number" value={form.total_amount} onChange={e=>setForm({...form, total_amount:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
              <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Advance ₹</Label><Input type="number" value={form.advance_received} onChange={e=>setForm({...form, advance_received:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
            </div>
            <div><Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Due date</Label><Input type="date" value={form.due_date} onChange={e=>setForm({...form, due_date:e.target.value})} className="mt-2 bg-[#141417] border-[#27272A]"/></div>
            <div>
              <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Status</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {STATUS.map(s => (
                  <button key={s} onClick={()=>setForm({...form, status:s})} className={`py-2 rounded-xl text-xs uppercase no-tap ${form.status===s ? "bg-[#D4AF37] text-black" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"}`}>{s}</button>
                ))}
              </div>
            </div>
            <Button data-testid="adv-save-btn" onClick={save} className="w-full h-12 rounded-2xl text-black font-semibold" style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}>Save Client</Button>
          </div>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
