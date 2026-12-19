import { Link, useLocation } from 'react-router-dom';
import { Activity, Menu, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { label: 'Overview', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Phone', to: '/phone' },
  { label: 'Simulation', to: '/simulation' },
  { label: 'Impact', to: '/impact' },
  { label: 'Pilot & Cost', to: '/readiness' },
  { label: 'Admin', to: '/admin' },
];

export function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFE5EA] bg-white">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-3">
        <Link to="/" className="flex items-center gap-2 text-[#1F2A37]">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#E3EFF6] text-[#2F6F8F]">
            <Activity size={18} strokeWidth={1.5} />
          </span>
          <span className="text-[16px] font-semibold tracking-tight">GoldenMinute</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[#E3EFF6] text-[#2F6F8F]'
                    : 'text-[#566170] hover:bg-[#F7F9FA] hover:text-[#1F2A37]'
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
          className="rounded-[10px] border border-[#DFE5EA] bg-white p-2 text-[#1F2A37] md:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-[#DFE5EA] bg-white px-6 py-3 md:hidden" aria-label="Mobile">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`rounded-[10px] px-3 py-2 text-[13px] font-medium ${
                  pathname === item.to ? 'bg-[#E3EFF6] text-[#2F6F8F]' : 'text-[#566170]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
