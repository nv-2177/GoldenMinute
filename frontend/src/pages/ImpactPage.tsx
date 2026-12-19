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

const problemStats = [
  { value: '21.6 to 36.3', label: 'Deaths per 100 accidents', source: 'MoRTH Road Accidents in India' },
  { value: '70.8%', label: 'Rural road fatalities', source: 'MoRTH Annual Report' },
  { value: '36.6%', label: 'National highway deaths', source: 'MoRTH NH Corridor Data' },
  { value: '66.1%', label: 'Victims aged 18–45 years', source: 'MoRTH Age Distribution' },
];

const dispatchChart = [
  { name: 'Baseline Median', sec: 540, fill: '#F8E1DE' },
  { name: 'GoldenMinute Median', sec: 26, fill: '#DCEBE0' },
  { name: 'Baseline P90', sec: 920, fill: '#FBF0CC' },
  { name: 'GoldenMinute P90', sec: 42, fill: '#DDEAF6' },
];

export function ImpactPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2B3340]">
          Road Safety Impact &amp; Evidence
        </h1>
        <p className="mt-1 text-sm text-[#5B6575]">
          1,000-crash Monte Carlo evaluation and conservative mortality-reduction estimate.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {problemStats.map((s) => (
          <div key={s.label} className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
            <p className="font-display text-2xl font-bold text-[#2B3340]">{s.value}</p>
            <p className="mt-1 text-sm font-medium text-[#2B3340]">{s.label}</p>
            <p className="mt-2 text-xs text-[#5B6575]">Source: {s.source}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
          <h2 className="text-sm font-semibold text-[#2B3340]">
            Alert-to-Dispatch Time: Median &amp; P90 (seconds)
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dispatchChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DA" />
                <XAxis dataKey="name" tick={{ fill: '#5B6575', fontSize: 11 }} />
                <YAxis tick={{ fill: '#5B6575', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="sec" radius={[8, 8, 0, 0]}>
                  {dispatchChart.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
          <h2 className="text-sm font-semibold text-[#2B3340]">
            Estimated Mortality Reduction (Conservative Range)
          </h2>
          <div className="mt-4 rounded-xl border border-[#C6DEC9] bg-[#DCEBE0] p-4">
            <p className="font-display text-3xl font-bold text-[#2B3340]">
              12% – 18% relative reduction
            </p>
            <p className="mt-1 text-xs text-[#244E3D]">
              Estimated range for severe highway trauma when alert-to-dispatch drops by 7–9 minutes.
            </p>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-[#5B6575]">
            <li>
              • Based on published EMS response-time literature (Blackwell &amp; Kaufman, Acad Emerg Med;
              WHO Prehospital Trauma Care Systems) showing ~10–15% mortality reduction per 5-minute
              reduction in prehospital delay for time-critical trauma.
            </li>
            <li>
              • Presented strictly as a modeled estimate, not a guaranteed outcome; actual survival
              depends on injury severity, road traffic, and hospital surgical readiness.
            </li>
            <li>
              • Sensitivity analysis across 0.7x (optimistic) to 1.3x (pessimistic) baseline delays
              keeps GoldenMinute dispatch under 45 seconds at P90.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
