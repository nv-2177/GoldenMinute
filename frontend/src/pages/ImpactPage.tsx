import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';

const problemStats = [
  { value: '21.6–36.3', label: 'Deaths per 100 accidents', source: 'MoRTH' },
  { value: '70.8%', label: 'Rural road fatalities', source: 'MoRTH' },
  { value: '36.6%', label: 'National highway deaths', source: 'MoRTH' },
  { value: '66.1%', label: 'Victims aged 18–45', source: 'MoRTH' },
];

const dispatchChart = [
  { name: 'Baseline Median', sec: 566 },
  { name: 'GoldenMinute Median', sec: 26 },
  { name: 'Baseline P90', sec: 851 },
  { name: 'GoldenMinute P90', sec: 44 },
];

export function ImpactPage() {
  return (
    <div className="mx-auto max-w-[1200px] space-y-6 p-6">
      <div>
        <h1 className="text-[28px] font-semibold text-[#1F2A37]">Impact Evaluation</h1>
        <p className="text-[14px] text-[#566170]">1,000-crash Monte Carlo model on NH-48 Tamil Nadu.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {problemStats.map((s) => (
          <div key={s.label} className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
            <p className="text-[32px] font-semibold text-[#1F2A37]">{s.value}</p>
            <p className="mt-1 text-[13px] text-[#1F2A37]">{s.label}</p>
            <p className="mt-1 text-[12px] text-[#566170]">{s.source}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
          <h2 className="text-[16px] font-semibold text-[#1F2A37]">Alert-to-Dispatch (seconds)</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dispatchChart}>
                <XAxis dataKey="name" tick={{ fill: '#566170', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Bar dataKey="sec" radius={[8, 8, 0, 0]}>
                  <Cell fill="#FBE4E1" />
                  <Cell fill="#E1F2E8" />
                  <Cell fill="#FBE4E1" />
                  <Cell fill="#E1F2E8" />
                  <LabelList dataKey="sec" position="top" fill="#1F2A37" fontSize={12} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#DFE5EA] bg-white p-5">
          <h2 className="text-[16px] font-semibold text-[#1F2A37]">Estimated Mortality Reduction</h2>
          <div className="mt-4 rounded-[10px] bg-[#E1F2E8] p-4">
            <p className="text-[28px] font-semibold text-[#3D8A5F]">12% – 18%</p>
            <p className="mt-1 text-[13px] text-[#1F2A37]">Modeled relative reduction range</p>
          </div>
          <details className="mt-4 text-[13px] text-[#566170]">
            <summary className="cursor-pointer font-medium text-[#1F2A37]">Details &amp; Citations</summary>
            <p className="mt-2">
              Derived conservatively from Blackwell &amp; Kaufman (Acad Emerg Med) and WHO Prehospital Trauma Care Systems (~10–15% mortality reduction per 5-minute prehospital time saved). Modeled estimate only.
            </p>
          </details>
        </div>
      </div>
    </div>
  );
}
