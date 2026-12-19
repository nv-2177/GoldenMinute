import { Radio, Wifi } from 'lucide-react';
import type { Severity } from '../types';

export function SeverityChip({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    minor: 'bg-[#DCEBE0] text-[#244E3D] border-[#C6DEC9]',
    moderate: 'bg-[#FBF0CC] text-[#664D03] border-[#EFE0A8]',
    critical: 'bg-[#F8E1DE] text-[#7D2922] border-[#ECC8C3]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}

export function ChannelBadge({ channel }: { channel: 'Data' | 'SMS' }) {
  const isSms = channel === 'SMS';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isSms
          ? 'border-[#D9D2EB] bg-[#E8E3F4] text-[#3F3363]'
          : 'border-[#C8DCF0] bg-[#DDEAF6] text-[#244666]'
      }`}
    >
      {isSms ? <Radio className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
      {channel}
    </span>
  );
}
