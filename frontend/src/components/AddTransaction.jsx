import React, { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { toast } from "sonner";
import api from "../lib/api";

const TYPES = [
  { v: "expense", label: "Expense" },
  { v: "income", label: "Income" },
  { v: "advance", label: "Advance" },
  { v: "transfer", label: "Transfer" },
];
const MODES = ["cash", "upi", "bank", "card"];
const EXP_CATS = ["Petrol","Food","Tea","Travel","Shopping","EMI","Rent","Office","Staff","Misc"];
const INC_CATS = ["Advance","Client Payment","Salary","Refund","Cash Received"];

export const AddTransaction = ({ open, onOpenChange, prefill, editId, onSaved }) => {
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Misc");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [person, setPerson] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (prefill && open) {
      setType(prefill.type || "expense");
      setAmount(prefill.amount ? String(prefill.amount) : "");
      setCategory(prefill.category || "Misc");
      setPaymentMode(prefill.payment_mode || "cash");
      setPerson(prefill.person || "");
      setNotes(prefill.notes || "");
    }
    if (open && !prefill) {
      setType("expense"); setAmount(""); setCategory("Misc"); setPaymentMode("cash"); setPerson(""); setNotes("");
    }
  }, [prefill, open]);

  const cats = type === "expense" ? EXP_CATS : type === "transfer" ? [...EXP_CATS, ...INC_CATS] : INC_CATS;

  const playSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = "sine"; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      o.start(); o.stop(ctx.currentTime + 0.26);
    } catch {}
  };

  const submit = async () => {
    if (!amount || Number(amount) <= 0) { toast.error("Enter a valid amount"); return; }
    setSaving(true);
    try {
      const payload = { type, amount: Number(amount), category, payment_mode: paymentMode, person, notes };
      if (editId) {
        await api.put(`/transactions/${editId}`, payload);
        toast.success("Updated", { description: `${type} of ₹${amount}` });
      } else {
        await api.post("/transactions", payload);
        playSound();
        toast.success("Saved", { description: `${type} of ₹${amount} recorded` });
      }
      onSaved && onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error("Failed to save");
    } finally { setSaving(false); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="bg-[#0A0A0C] border-t border-[#27272A] rounded-t-3xl text-white max-w-md mx-auto px-5 pb-8 pt-4 max-h-[90vh] overflow-y-auto"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="font-serif-pl text-3xl text-white">{editId ? "Edit Entry" : "New Entry"}</SheetTitle>
          <p className="text-xs uppercase tracking-[0.25em] text-[#D4AF37]">{editId ? "Update" : "Fast Add"}</p>
        </SheetHeader>

        {/* Type segmented */}
        <div className="grid grid-cols-4 gap-2 mt-5">
          {TYPES.map(t => (
            <button
              key={t.v}
              onClick={() => { setType(t.v); setCategory(t.v === "expense" ? "Misc" : "Cash Received"); }}
              data-testid={`type-${t.v}`}
              className={`py-2 rounded-xl text-xs uppercase tracking-wider transition no-tap ${type===t.v ? "bg-[#D4AF37] text-black" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"}`}
            >{t.label}</button>
          ))}
        </div>

        {/* Amount */}
        <div className="mt-6">
          <div className="text-xs uppercase tracking-[0.2em] text-[#D4AF37]">Amount</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-serif-pl text-4xl text-[#A1A1A8]">₹</span>
            <input
              data-testid="transaction-amount-input"
              autoFocus
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="flex-1 bg-transparent border-b border-white/15 focus:border-[#D4AF37] outline-none font-serif-pl text-5xl text-white pb-1 placeholder-white/20"
            />
          </div>
        </div>

        {/* Category chips */}
        <div className="mt-5">
          <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Category</Label>
          <div className="flex flex-wrap gap-2 mt-2">
            {cats.map(c => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                data-testid={`cat-${c}`}
                className={`px-3 py-1.5 rounded-full text-xs no-tap transition ${category===c ? "bg-[#D4AF37] text-black border-[#D4AF37]" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"} border`}
              >{c}</button>
            ))}
          </div>
        </div>

        {/* Payment mode */}
        <div className="mt-5">
          <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Payment Mode</Label>
          <div className="grid grid-cols-4 gap-2 mt-2">
            {MODES.map(m => (
              <button
                key={m}
                onClick={() => setPaymentMode(m)}
                data-testid={`mode-${m}`}
                className={`py-2 rounded-xl text-xs uppercase tracking-wider no-tap ${paymentMode===m ? "bg-white text-black" : "bg-[#141417] border border-[#27272A] text-[#A1A1A8]"}`}
              >{m}</button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Person / Client (optional)</Label>
          <Input data-testid="txn-person" value={person} onChange={e => setPerson(e.target.value)} className="mt-2 bg-[#141417] border-[#27272A]" placeholder="e.g. Rahul" />
        </div>

        <div className="mt-4">
          <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Notes</Label>
          <Textarea data-testid="txn-notes" value={notes} onChange={e => setNotes(e.target.value)} className="mt-2 bg-[#141417] border-[#27272A]" placeholder="Any extra details" />
        </div>

        <Button
          data-testid="transaction-save-btn"
          disabled={saving}
          onClick={submit}
          className="mt-6 w-full h-12 rounded-2xl text-black font-semibold"
          style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}
        >
          {saving ? "Saving…" : (editId ? "Update Entry" : "Save Entry")}
        </Button>
      </SheetContent>
    </Sheet>
  );
};

export default AddTransaction;
