import { Link, useLocation } from 'react-router-dom';
import { Activity, Menu, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { label: 'Overview', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Simulation', to: '/simulation' },
  { label: 'Impact', to: '/impact' },
  { label: 'Pilot & Cost', to: '/readiness' },
  { label: 'Report a crash', to: '/phone' },
  { label: 'Admin', to: '/admin' },
];

export function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E2DA] bg-[#FAF8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-[#2B3340]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E7E2DA] bg-[#DCEBE0] text-[#3E7C78]">
            <Activity className="h-5 w-5" />
          </span>
          <div>
            <span className="font-display text-lg font-bold tracking-tight">
              GoldenMinute
            </span>
            <span className="hidden text-xs text-[#5B6575] sm:block">
              NH-48 Tamil Nadu Corridor
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#DCEBE0] text-[#2B3340]'
                    : 'text-[#5B6575] hover:bg-[#F2EFE9] hover:text-[#2B3340]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-lg border border-[#E7E2DA] bg-white p-2 text-[#2B3340] md:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-[#E7E2DA] bg-white px-4 py-3 md:hidden" aria-label="Mobile">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-[#DCEBE0] text-[#2B3340]'
                      : 'text-[#5B6575] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
