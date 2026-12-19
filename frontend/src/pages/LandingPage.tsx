import { Link } from 'react-router-dom';
import { Ambulance, ArrowRight, Bell, Building2, Smartphone } from 'lucide-react';

const stats = [
  { value: '21.6–36.3', label: 'Deaths per 100 accidents', source: 'MoRTH' },
  { value: '70.8%', label: 'Rural road fatalities', source: 'MoRTH' },
  { value: '36.6%', label: 'National highway deaths', source: 'MoRTH' },
  { value: '66.1%', label: 'Victims aged 18–45', source: 'MoRTH' },
];

const steps = [
  { title: 'Detect', label: 'On-device g-force & speed drop', icon: Smartphone },
  { title: 'Alert', label: 'Data or SMS in 10 seconds', icon: Bell },
  { title: 'Dispatch', label: 'Nearest 108 unit · 20s SLA', icon: Ambulance },
  { title: 'Respond', label: 'Trauma-capable hospital match', icon: Building2 },
];

export function LandingPage() {
  return (
    <div className="bg-[#F7F9FA]">
      {/* 1. Hero */}
      <section className="mx-auto max-w-[1200px] px-6 py-14">
        <div className="max-w-2xl">
          <h1 className="font-hero text-[40px] font-semibold leading-[1.15] text-[#1F2A37]">
            From impact to the right ambulance in under 60 seconds
          </h1>
          <p className="mt-4 text-[16px] text-[#566170]">
            Automatic crash detection over cellular data or SMS for Indian highways.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#2F6F8F] px-5 py-2.5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#25597A]"
            >
              Open dashboard
              <ArrowRight size={18} strokeWidth={1.5} />
            </Link>
            <Link
              to="/phone"
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#DFE5EA] bg-white px-5 py-2.5 text-[14px] font-medium text-[#1F2A37] transition-colors duration-150 hover:bg-[#F7F9FA]"
            >
              Try phone demo
            </Link>
          </div>
        </div>
      </section>

      {/* 2. 4 Stat Cards */}
      <section className="mx-auto max-w-[1200px] px-6 pb-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-[10px] border border-[#DFE5EA] bg-white p-5 shadow-sm"
            >
              <p className="text-[32px] font-semibold leading-none text-[#1F2A37]">
                {s.value}
              </p>
              <p className="mt-2 text-[13px] font-medium text-[#1F2A37]">{s.label}</p>
              <p className="mt-1 text-[12px] text-[#566170]">{s.source}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. 4-Step Flow */}
      <section className="mx-auto max-w-[1200px] px-6 pb-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-[10px] border border-[#DFE5EA] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between text-[#2F6F8F]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#E3EFF6]">
                    <Icon size={18} strokeWidth={1.5} />
                  </span>
                  <span className="text-[12px] font-medium text-[#566170]">0{i + 1}</span>
                </div>
                <p className="mt-4 text-[16px] font-semibold text-[#1F2A37]">{step.title}</p>
                <p className="mt-1 text-[13px] text-[#566170]">{step.label}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Footer */}
      <footer className="border-t border-[#DFE5EA] bg-white py-5">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 text-[13px] text-[#566170]">
          <span className="font-medium text-[#1F2A37]">GoldenMinute · NH-48 Tamil Nadu</span>
          <div className="flex gap-5">
            <Link to="/dashboard" className="hover:text-[#1F2A37]">Dashboard</Link>
            <Link to="/phone" className="hover:text-[#1F2A37]">Phone</Link>
            <Link to="/impact" className="hover:text-[#1F2A37]">Impact</Link>
            <Link to="/bystander/INC-2041" className="hover:text-[#1F2A37]">Bystander</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
