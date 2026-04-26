import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import api, { API, fmtINR } from "../lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from "recharts";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "../components/ui/button";

const COLORS = ["#D4AF37", "#F5D061", "#A1A1A8", "#52525B", "#F87171", "#34D399", "#FFFFFF", "#27272A"];

export default function Reports() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get("/dashboard/summary").then(r => setData(r.data));
  }, []);

  const downloadFile = async (kind) => {
    const token = localStorage.getItem("pl_token");
    const res = await fetch(`${API}/export/${kind}?period=month`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `parshledger.${kind === "excel" ? "xlsx" : "pdf"}`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="text-xs uppercase tracking-[0.3em] text-[#D4AF37] mt-4">Reports</div>
      <h1 className="font-serif-pl text-5xl mt-1 leading-none">Your <span className="italic shimmer-gold">numbers.</span></h1>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <Button onClick={()=>downloadFile("pdf")} data-testid="export-pdf-btn" variant="outline" className="h-12 rounded-2xl bg-[#141417] border-[#27272A] hover:bg-[#1a1a1d] text-white">
          <FileText size={16} className="mr-2 text-[#D4AF37]"/> PDF
        </Button>
        <Button onClick={()=>downloadFile("excel")} data-testid="export-excel-btn" variant="outline" className="h-12 rounded-2xl bg-[#141417] border-[#27272A] hover:bg-[#1a1a1d] text-white">
          <FileSpreadsheet size={16} className="mr-2 text-[#D4AF37]"/> Excel
        </Button>
      </div>

      <div className="glass p-5 mt-6">
        <div className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37]">Weekly Expense</div>
        <div className="h-56 mt-3" data-testid="chart-weekly">
          <ResponsiveContainer>
            <BarChart data={data?.weekly_expense || []}>
              <XAxis dataKey="day" stroke="#A1A1A8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: "#141417", border: "1px solid #27272A", borderRadius: 12, color: "#fff" }} />
              <Bar dataKey="amount" radius={[8,8,0,0]} fill="#D4AF37" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass p-5 mt-4">
        <div className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37]">Income vs Expense (6m)</div>
        <div className="h-60 mt-3" data-testid="chart-monthly">
          <ResponsiveContainer>
            <LineChart data={data?.monthly_compare || []}>
              <CartesianGrid stroke="#1a1a1d" vertical={false} />
              <XAxis dataKey="month" stroke="#A1A1A8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: "#141417", border: "1px solid #27272A", borderRadius: 12, color: "#fff" }} />
              <Line type="monotone" dataKey="income" stroke="#D4AF37" strokeWidth={2.4} dot={{ r: 3, fill: "#D4AF37" }} />
              <Line type="monotone" dataKey="expense" stroke="#F87171" strokeWidth={2.4} dot={{ r: 3, fill: "#F87171" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 mt-2 text-[11px] text-[#A1A1A8]">
          <span><span className="inline-block w-2 h-2 rounded-full bg-[#D4AF37] mr-1"/> Income</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-[#F87171] mr-1"/> Expense</span>
        </div>
      </div>

      <div className="glass p-5 mt-4">
        <div className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37]">Category Breakdown (this month)</div>
        <div className="h-64 mt-3" data-testid="chart-pie">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data?.category_breakdown || []}
                dataKey="amount" nameKey="category" innerRadius={48} outerRadius={84} stroke="none"
              >
                {(data?.category_breakdown || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#141417", border: "1px solid #27272A", borderRadius: 12, color: "#fff" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {(data?.category_breakdown || []).slice(0,8).map((c, i) => (
            <div key={c.category} className="text-[11px] text-[#A1A1A8] flex items-center">
              <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: COLORS[i % COLORS.length] }} />
              {c.category} · {fmtINR(c.amount)}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
