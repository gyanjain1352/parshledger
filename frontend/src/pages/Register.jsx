import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { Logo } from "../components/Logo";

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("Password must be at least 6 chars"); return; }
    setBusy(true);
    try {
      await register(name, email, password);
      toast.success("Account created");
      nav("/");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Registration failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen flex items-center" style={{
      background: "radial-gradient(800px 400px at 20% 10%, rgba(212,175,55,0.18), transparent 60%), #0A0A0C"
    }}>
      <div className="max-w-md mx-auto w-full px-6 fade-in-up">
        <div className="mb-10"><Logo size={44} /></div>
        <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]">Create Account</div>
        <h1 className="font-serif-pl text-5xl mt-2 leading-none">Begin your <span className="shimmer-gold italic">ledger.</span></h1>

        <form onSubmit={submit} className="mt-10 space-y-5">
          <div>
            <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Name</Label>
            <Input data-testid="register-name" required value={name} onChange={e=>setName(e.target.value)} className="mt-2 bg-transparent border-x-0 border-t-0 border-b border-white/15 rounded-none px-0 focus-visible:ring-0 focus:border-[#D4AF37] text-lg h-12" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Email</Label>
            <Input data-testid="register-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 bg-transparent border-x-0 border-t-0 border-b border-white/15 rounded-none px-0 focus-visible:ring-0 focus:border-[#D4AF37] text-lg h-12" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Password</Label>
            <Input data-testid="register-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 bg-transparent border-x-0 border-t-0 border-b border-white/15 rounded-none px-0 focus-visible:ring-0 focus:border-[#D4AF37] text-lg h-12" />
          </div>
          <Button data-testid="register-submit" disabled={busy} className="w-full h-12 rounded-2xl text-black font-semibold" style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}>
            {busy ? "Creating…" : "Create Account"}
          </Button>
        </form>
        <div className="mt-8 text-sm text-[#A1A1A8]">
          Already have an account? <Link to="/login" className="text-[#D4AF37] hover:underline">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
