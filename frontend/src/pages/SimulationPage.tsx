import { useEffect, useState } from 'react';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Play, RefreshCw } from 'lucide-react';
import { api } from '../api';
import type { SimulationResult } from '../types';

export function SimulationPage() {
  const [data, setData] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runSim = async () => {
    setLoading(true);
    try {
      const res = await api.runSimulation(200);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSim();
  }, []);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold text-[#1F2A37]">Corridor Simulation</h1>
          <p className="text-[14px] text-[#566170]">200 synthetic crashes on NH-48 Tamil Nadu.</p>
        </div>
        <button
          type="button"
          onClick={runSim}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-[10px] bg-[#2F6F8F] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#25597A] disabled:opacity-60"
        >
          {loading ? <RefreshCw size={18} strokeWidth={1.5} className="animate-spin" /> : <Play size={18} strokeWidth={1.5} />}
          Run 200 crashes
        </button>
      </div>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
              <p className="text-[32px] font-semibold text-[#1F2A37]">{data.baseline_median_dispatch_sec}s</p>
              <p className="mt-1 text-[13px] text-[#566170]">Baseline median dispatch</p>
            </div>
            <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
              <p className="text-[32px] font-semibold text-[#3D8A5F]">{data.goldenminute_median_dispatch_sec}s</p>
              <p className="mt-1 text-[13px] text-[#566170]">GoldenMinute median</p>
            </div>
            <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
              <p className="text-[32px] font-semibold text-[#1F2A37]">
                {data.baseline_wrong_hospital_pct}% → {data.goldenminute_wrong_hospital_pct}%
              </p>
              <p className="mt-1 text-[13px] text-[#566170]">Wrong-hospital transfers</p>
            </div>
            <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
              <p className="text-[32px] font-semibold text-[#1F2A37]">
                {(data.precision * 100).toFixed(0)}% / {(data.recall * 100).toFixed(0)}%
              </p>
              <p className="mt-1 text-[13px] text-[#566170]">Precision / Recall</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
              <h2 className="text-[16px] font-semibold text-[#1F2A37]">Median Dispatch (seconds)</h2>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.dispatch_comparison}>
                    <XAxis dataKey="stage" tick={{ fill: '#566170', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Bar dataKey="seconds" radius={[8, 8, 0, 0]}>
                      <Cell fill="#FBE4E1" />
                      <Cell fill="#E1F2E8" />
                      <LabelList dataKey="seconds" position="top" fill="#1F2A37" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
              <h2 className="text-[16px] font-semibold text-[#1F2A37]">Wrong-Hospital Rate (%)</h2>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.transfer_comparison}>
                    <XAxis dataKey="system" tick={{ fill: '#566170', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Bar dataKey="wrong_pct" radius={[8, 8, 0, 0]}>
                      <Cell fill="#FCF1D9" />
                      <Cell fill="#E3EFF6" />
                      <LabelList dataKey="wrong_pct" position="top" fill="#1F2A37" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <details className="rounded-[10px] border border-[#DFE5EA] bg-white p-4 text-[13px]">
            <summary className="cursor-pointer font-semibold text-[#1F2A37]">Details &amp; Baseline Assumptions</summary>
            <ul className="mt-3 space-y-1.5 text-[#566170]">
              {data.assumptions.map((a, i) => <li key={i}>• {a}</li>)}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
