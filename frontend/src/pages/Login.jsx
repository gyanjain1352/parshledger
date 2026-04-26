import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { Logo } from "../components/Logo";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
      toast.success("Welcome back");
      nav("/");
    } catch {
      toast.error("Invalid credentials");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center" style={{
      background: "radial-gradient(800px 400px at 80% 10%, rgba(212,175,55,0.18), transparent 60%), radial-gradient(900px 500px at 10% 90%, rgba(212,175,55,0.10), transparent 60%), #0A0A0C"
    }}>
      <div className="max-w-md mx-auto w-full px-6 fade-in-up">
        <div className="mb-10"><Logo size={44} /></div>
        <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]">Sign In</div>
        <h1 className="font-serif-pl text-5xl mt-2 leading-none">Welcome,<br/><span className="shimmer-gold">Founder</span></h1>
        <p className="text-[#A1A1A8] mt-3 text-sm">Track every rupee with the precision of a luxury timepiece.</p>

        <form onSubmit={submit} className="mt-10 space-y-5">
          <div>
            <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Email</Label>
            <Input data-testid="login-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 bg-transparent border-x-0 border-t-0 border-b border-white/15 rounded-none px-0 focus-visible:ring-0 focus:border-[#D4AF37] text-lg h-12" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Password</Label>
            <Input data-testid="login-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 bg-transparent border-x-0 border-t-0 border-b border-white/15 rounded-none px-0 focus-visible:ring-0 focus:border-[#D4AF37] text-lg h-12" />
          </div>
          <Button data-testid="login-submit" disabled={busy} className="w-full h-12 rounded-2xl text-black font-semibold" style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}>
            {busy ? "Signing in…" : "Sign In"}
          </Button>
        </form>

        <div className="mt-8 text-sm text-[#A1A1A8]">
          New to ParshLedger? <Link to="/register" data-testid="login-go-register" className="text-[#D4AF37] hover:underline">Create account</Link>
        </div>
      </div>
    </div>
  );
}
