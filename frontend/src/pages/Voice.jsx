import React, { useEffect, useRef, useState } from "react";
import AppShell from "../components/AppShell";
import { Mic, Square, Sparkles } from "lucide-react";
import api from "../lib/api";
import { toast } from "sonner";
import AddTransaction from "../components/AddTransaction";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

export default function Voice() {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [prefill, setPrefill] = useState(null);
  const [open, setOpen] = useState(false);
  const [parsing, setParsing] = useState(false);
  const recRef = useRef(null);

  const supported = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

  const start = () => {
    if (!supported) { toast.error("Voice not supported. Type the entry manually."); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "hi-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let str = "";
      for (let i = e.resultIndex; i < e.results.length; i++) str += e.results[i][0].transcript;
      setText(str);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true); setText(""); rec.start();
  };
  const stop = () => { recRef.current?.stop(); setListening(false); };

  const parse = async () => {
    if (!text.trim()) { toast.error("Speak or type something first"); return; }
    setParsing(true);
    try {
      const { data } = await api.post("/voice/parse", { text });
      setPrefill(data); setOpen(true);
      toast.success("Parsed", { description: `${data.type} · ₹${data.amount} · ${data.category}` });
    } catch {
      toast.error("Couldn't parse, please add manually");
    } finally { setParsing(false); }
  };

  useEffect(() => () => { try { recRef.current?.stop(); } catch {} }, []);

  return (
    <AppShell onVoice={start}>
      <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37] mt-4">Voice Entry</div>
      <h1 className="font-serif-pl text-5xl mt-1 leading-none">Speak your <span className="italic shimmer-gold">expense.</span></h1>
      <p className="text-[#A1A1A8] text-sm mt-3">Try: "आज 500 पेट्रोल", "Rahul se 10000 advance mila", "250 chai cash".</p>

      <div className="flex items-center justify-center mt-10">
        <button
          data-testid="voice-mic-btn"
          onClick={listening ? stop : start}
          className="relative w-44 h-44 rounded-full flex items-center justify-center text-black no-tap"
          style={{ background: listening ? "linear-gradient(135deg,#F87171,#D4AF37)" : "linear-gradient(135deg,#F5D061,#D4AF37)", boxShadow: "0 0 60px rgba(212,175,55,0.45)" }}
        >
          {listening && <>
            <span className="pulse-ring" />
            <span className="pulse-ring delay-1" />
            <span className="pulse-ring delay-2" />
          </>}
          {listening ? <Square size={48} strokeWidth={1.6} /> : <Mic size={56} strokeWidth={1.6} />}
        </button>
      </div>

      <div className="mt-10">
        <div className="text-xs uppercase tracking-[0.2em] text-[#A1A1A8]">Transcript</div>
        <Input data-testid="voice-transcript" value={text} onChange={e=>setText(e.target.value)} placeholder={listening ? "Listening…" : "or type here"} className="mt-2 bg-[#141417] border-[#27272A] h-12 text-base" />
      </div>

      <Button onClick={parse} data-testid="voice-parse-btn" disabled={parsing} className="mt-5 w-full h-12 rounded-2xl text-black font-semibold" style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}>
        <Sparkles size={16} className="mr-2" /> {parsing ? "Parsing…" : "Parse with AI"}
      </Button>

      <AddTransaction open={open} onOpenChange={setOpen} prefill={prefill} onSaved={() => { setText(""); setPrefill(null); }} />
    </AppShell>
  );
}
