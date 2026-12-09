import { ShieldCheck, TriangleAlert } from 'lucide-react';
import type { PersistStatus } from '../types';

interface PersistenceBadgeProps {
  status: PersistStatus;
  inline?: boolean;
}

export default function PersistenceBadge({ status, inline }: PersistenceBadgeProps) {
  if (status === 'desconhecido') return null;
  const blindado = status === 'blindado';

  return (
    <div
      className={[
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border-2',
        blindado
          ? 'border-[#E2E8F0] bg-[#1E40AF] text-white'
          : 'border-[#0F172A] bg-[#E2E8F0] text-[#0F172A]',
        inline ? 'whitespace-nowrap' : '',
      ].join(' ')}
    >
      {blindado ? <ShieldCheck size={14} /> : <TriangleAlert size={14} className="shrink-0" />}
      {blindado ? '🛡️ Memória Blindada' : '⚠️ Instale na tela inicial para blindar dados'}
    </div>
  );
}
