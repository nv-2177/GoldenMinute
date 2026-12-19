import { AlertCircle, AlertTriangle, CheckCircle2, Radio, Wifi } from 'lucide-react';
import type { Severity } from '../types';

export function SeverityChip({ severity }: { severity: Severity }) {
  if (severity === 'critical') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE4E1] px-2.5 py-0.5 text-[12px] font-medium text-[#C8453B]">
        <AlertCircle size={14} strokeWidth={1.5} />
        Critical
      </span>
    );
  }
  if (severity === 'moderate') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FCF1D9] px-2.5 py-0.5 text-[12px] font-medium text-[#9A6B16]">
        <AlertTriangle size={14} strokeWidth={1.5} />
        Moderate
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#E1F2E8] px-2.5 py-0.5 text-[12px] font-medium text-[#3D8A5F]">
      <CheckCircle2 size={14} strokeWidth={1.5} />
      Minor
    </span>
  );
}

export function ChannelBadge({ channel }: { channel: 'Data' | 'SMS' }) {
  const isSms = channel === 'SMS';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
        isSms
          ? 'bg-[#FCF1D9] text-[#9A6B16]'
          : 'bg-[#E3EFF6] text-[#2F6F8F]'
      }`}
    >
      {isSms ? <Radio size={14} strokeWidth={1.5} /> : <Wifi size={14} strokeWidth={1.5} />}
      {channel}
    </span>
  );
}
