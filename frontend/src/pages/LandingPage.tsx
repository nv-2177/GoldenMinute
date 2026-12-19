import { Link } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  ArrowRight,
  Bell,
  Building2,
  MapPin,
  Smartphone,
} from 'lucide-react';

const stats = [
  {
    value: '21.6 to 36.3',
    label: 'Deaths per 100 accidents',
    detail: 'Rising fatality rate on Indian highways over the past decade.',
    bg: 'bg-[#F8E1DE]',
  },
  {
    value: '70.8%',
    label: 'Rural road fatalities',
    detail: 'Most severe crashes occur outside urban hospital clusters.',
    bg: 'bg-[#FBF0CC]',
  },
  {
    value: '36.6%',
    label: 'National highway deaths',
    detail: 'High-speed corridors account for over a third of all road deaths.',
    bg: 'bg-[#DDEAF6]',
  },
  {
    value: '66.1%',
    label: 'Aged 18–45 years',
    detail: 'Working-age adults bear the heaviest burden of highway trauma.',
    bg: 'bg-[#E8E3F4]',
  },
];

const steps = [
  {
    title: 'Detect',
    desc: 'Phone accelerometer, gyroscope, and GPS speed drop fuse to identify high-g impacts.',
    icon: Smartphone,
    tint: 'bg-[#DCEBE0]',
  },
  {
    title: 'Alert',
    desc: 'After a 10-second cancel window, coordinates and medical ID transmit via Data or SMS.',
    icon: Bell,
    tint: 'bg-[#DDEAF6]',
  },
  {
    title: 'Dispatch',
    desc: 'The nearest available 108 unit is assigned with 20-second auto-escalation if unaccepted.',
    icon: Ambulance,
    tint: 'bg-[#FBF0CC]',
  },
  {
    title: 'Respond',
    desc: 'Trauma hospitals are scored by level, ETA, beds, and blood stock and pre-alerted.',
    icon: Building2,
    tint: 'bg-[#E8E3F4]',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E2DA] bg-[#DCEBE0] px-3 py-1 text-xs font-medium text-[#2B3340]">
              <MapPin className="h-3.5 w-3.5 text-[#3E7C78]" />
              NH-48 Tamil Nadu Pilot Corridor
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-[#2B3340] sm:text-5xl">
              From impact to the right ambulance in under 60 seconds
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5B6575] sm:text-lg">
              GoldenMinute detects severe highway crashes from a rider&apos;s phone,
              routes alerts over cellular data or SMS, and matches victims to
              trauma-ready hospitals.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#3E7C78] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#336864]"
              >
                Open dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/phone"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2DA] bg-white px-5 py-3 text-sm font-medium text-[#2B3340] shadow-card transition-colors hover:bg-[#F2EFE9]"
              >
                Try phone demo
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card">
              <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6575]">
                  Corridor Map Preview
                </span>
                <span className="rounded-full bg-[#DCEBE0] px-2.5 py-0.5 text-xs font-medium text-[#244E3D]">
                  NH-48 Live
                </span>
              </div>
              <svg
                viewBox="0 0 400 260"
                className="mt-4 w-full rounded-lg bg-[#FAF8F5]"
                role="img"
                aria-label="Static light map illustration of NH-48 highway corridor"
              >
                <rect width="400" height="260" fill="#FAF8F5" rx="8" />
                <path
                  d="M 30 210 Q 130 165, 210 130 T 370 55"
                  fill="none"
                  stroke="#E7E2DA"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M 30 210 Q 130 165, 210 130 T 370 55"
                  fill="none"
                  stroke="#3E7C78"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                />
                <circle cx="95" cy="180" r="10" fill="#DDEAF6" stroke="#2B5B84" strokeWidth="2" />
                <text x="95" y="184" textAnchor="middle" fontSize="10" fontWeight="700" fill="#2B3340">A</text>
                <text x="95" y="205" textAnchor="middle" fontSize="10" fill="#5B6575">108-KPM-04</text>

                <circle cx="210" cy="130" r="12" fill="#F8E1DE" stroke="#B94A40" strokeWidth="2" />
                <text x="210" y="134" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7D2922">!</text>
                <text x="210" y="156" textAnchor="middle" fontSize="10" fill="#2B3340" fontWeight="600">KM 142.4</text>

                <circle cx="325" cy="75" r="11" fill="#FFFFFF" stroke="#3E7C78" strokeWidth="2" />
                <text x="325" y="79" textAnchor="middle" fontSize="10" fontWeight="700" fill="#2B3340">H1</text>
                <text x="325" y="102" textAnchor="middle" fontSize="10" fill="#5B6575">CMC Vellore</text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#E7E2DA] bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-[#2B3340]">
            Why highway response times matter
          </h2>
          <p className="mt-1 text-sm text-[#5B6575]">
            National road accident indicators highlighting the gap between impact and trauma care.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-5 shadow-card"
              >
                <span
                  className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold text-[#2B3340] ${s.bg}`}
                >
                  {s.label}
                </span>
                <p className="mt-3 font-display text-2xl font-bold text-[#2B3340]">
                  {s.value}
                </p>
                <p className="mt-1.5 text-sm text-[#5B6575]">{s.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="font-display text-2xl font-bold text-[#2B3340]">
          How it works
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E2DA] ${step.tint} text-[#2B3340]`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold text-[#5B6575]">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#2B3340]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5B6575]">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[#E7E2DA] bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#5B6575] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-medium text-[#2B3340]">
            <Activity className="h-4 w-4 text-[#3E7C78]" />
            GoldenMinute Emergency Response Platform
          </div>
          <div className="flex gap-4">
            <Link to="/dashboard" className="hover:text-[#2B3340]">Dashboard</Link>
            <Link to="/phone" className="hover:text-[#2B3340]">Phone Demo</Link>
            <Link to="/simulation" className="hover:text-[#2B3340]">Simulation</Link>
            <Link to="/bystander/INC-2041" className="hover:text-[#2B3340]">Bystander View</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
