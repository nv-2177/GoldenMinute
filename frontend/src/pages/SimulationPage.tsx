import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2B3340]">
            Corridor Simulation &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-[#5B6575]">
            Monte Carlo evaluation of 200 synthetic events along the NH-48 Tamil Nadu stretch.
          </p>
        </div>
        <button
          type="button"
          onClick={runSim}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3E7C78] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#336864] disabled:opacity-60"
        >
          {loading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          Run 200-Crash Simulation
        </button>
      </div>

      {data && (
        <div className="mt-6 space-y-6">
          {/* Before / After Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <span className="rounded-md bg-[#F8E1DE] px-2 py-0.5 text-xs font-medium text-[#7D2922]">
                Baseline Manual Call
              </span>
              <p className="mt-3 font-display text-2xl font-bold text-[#2B3340]">
                {data.baseline_median_dispatch_sec}s
              </p>
              <p className="mt-1 text-xs text-[#5B6575]">
                Median alert-to-dispatch time
              </p>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <span className="rounded-md bg-[#DCEBE0] px-2 py-0.5 text-xs font-medium text-[#244E3D]">
                GoldenMinute Auto
              </span>
              <p className="mt-3 font-display text-2xl font-bold text-[#2B3340]">
                {data.goldenminute_median_dispatch_sec}s
              </p>
              <p className="mt-1 text-xs text-[#5B6575]">
                Median alert-to-dispatch time
              </p>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <span className="rounded-md bg-[#FBF0CC] px-2 py-0.5 text-xs font-medium text-[#664D03]">
                Wrong-Hospital Transfers
              </span>
              <p className="mt-3 font-display text-2xl font-bold text-[#2B3340]">
                {data.baseline_wrong_hospital_pct}% → {data.goldenminute_wrong_hospital_pct}%
              </p>
              <p className="mt-1 text-xs text-[#5B6575]">
                Baseline nearest vs. weighted scoring
              </p>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <span className="rounded-md bg-[#E8E3F4] px-2 py-0.5 text-xs font-medium text-[#3F3363]">
                Classifier Metrics
              </span>
              <p className="mt-3 font-display text-2xl font-bold text-[#2B3340]">
                {(data.precision * 100).toFixed(1)}% / {(data.recall * 100).toFixed(1)}%
              </p>
              <p className="mt-1 text-xs text-[#5B6575]">
                Precision / Recall ({data.total_events} events)
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <h2 className="text-sm font-semibold text-[#2B3340]">
                Median Alert-to-Dispatch Time (seconds)
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.dispatch_comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DA" />
                    <XAxis dataKey="stage" tick={{ fill: '#5B6575', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#5B6575', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="seconds" radius={[8, 8, 0, 0]}>
                      <Cell fill="#F8E1DE" />
                      <Cell fill="#DCEBE0" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <h2 className="text-sm font-semibold text-[#2B3340]">
                Wrong-Hospital Transfer Rate (%)
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.transfer_comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DA" />
                    <XAxis dataKey="system" tick={{ fill: '#5B6575', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#5B6575', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="wrong_pct" radius={[8, 8, 0, 0]}>
                      <Cell fill="#FBF0CC" />
                      <Cell fill="#DDEAF6" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Confusion Matrix & Assumptions */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <h2 className="text-sm font-semibold text-[#2B3340]">
                Crash Detection Confusion Matrix
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center text-xs">
                <div className="rounded-xl border border-[#C6DEC9] bg-[#DCEBE0] p-4">
                  <p className="text-[#244E3D]">True Positive (TP)</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#2B3340]">
                    {data.confusion_matrix.tp}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE0A8] bg-[#FBF0CC] p-4">
                  <p className="text-[#664D03]">False Positive (FP)</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#2B3340]">
                    {data.confusion_matrix.fp}
                  </p>
                </div>
                <div className="rounded-xl border border-[#ECC8C3] bg-[#F8E1DE] p-4">
                  <p className="text-[#7D2922]">False Negative (FN)</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#2B3340]">
                    {data.confusion_matrix.fn}
                  </p>
                </div>
                <div className="rounded-xl border border-[#C8DCF0] bg-[#DDEAF6] p-4">
                  <p className="text-[#244666]">True Negative (TN)</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#2B3340]">
                    {data.confusion_matrix.tn}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <h2 className="text-sm font-semibold text-[#2B3340]">
                Baseline Assumptions
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-[#5B6575]">
                {data.assumptions.map((item, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3E7C78]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
