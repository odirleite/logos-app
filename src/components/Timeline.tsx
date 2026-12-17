import { useMemo, useState } from 'react';
import type { Entry } from '../types';
import { isToday, isYesterday, formatDateBr } from '../utils/date';
import EntryCard from './EntryCard';

const PAGE_SIZE = 30;

interface TimelineProps {
  groups: [string, Entry[]][];
  onEdit: (entry: Entry) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCopy: (entry: Entry) => void;
  confirmId: string | null;
  onNew?: () => void;
}

function headerFor(date: string): string {
  const br = formatDateBr(date);
  if (isToday(date)) return `🌞 Hoje — ${br}`;
  if (isYesterday(date)) return `🌙 Ontem — ${br}`;
  return `📅 ${br}`;
}

export default function Timeline({ groups, onEdit, onRequestDelete, onConfirmDelete, onCopy, confirmId, onNew }: TimelineProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleGroups = useMemo(() => {
    let remaining = visibleCount;
    const result: [string, Entry[]][] = [];

    for (const [date, items] of groups) {
      if (remaining <= 0) break;
      result.push([date, items.slice(0, remaining)]);
      remaining -= items.length;
    }

    return result;
  }, [groups, visibleCount]);
  const total = useMemo(() => groups.reduce((sum, [, items]) => sum + items.length, 0), [groups]);

  if (groups.length === 0) {
    return (
      <div className="px-4 py-20 text-center">
        <div className="text-6xl mb-4" aria-hidden="true">🧭</div>
        <p className="text-lg font-black text-[#0F172A]">Nada por aqui… ainda!</p>
        <p className="mt-1.5 text-sm font-semibold text-[#475569]">
          Nenhum atendimento encontrado neste filtro.
        </p>
        {onNew && (
          <button
            onClick={onNew}
            className="mt-6 rounded-full bg-[#1E40AF] px-6 py-3.5 text-sm font-black text-white active:scale-95 transition"
          >
            🚀 Criar meu primeiro registro
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {visibleGroups.map(([date, items]) => (
        <section key={date}>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-black text-[#0F172A] uppercase tracking-wide truncate">
              {headerFor(date)}
            </h3>
            <span className="shrink-0 rounded-full bg-white border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-extrabold text-[#475569]">
              🧰 {items.length} {items.length === 1 ? 'atendimento' : 'atendimentos'}
            </span>
          </div>
          <div className="space-y-2.5">
            {items.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                onEdit={onEdit}
                onRequestDelete={onRequestDelete}
                onConfirmDelete={onConfirmDelete}
                onCopy={onCopy}
                confirmId={confirmId}
              />
            ))}
          </div>
        </section>
      ))}

      {visibleCount < total && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="w-full rounded-2xl border-2 border-[#1E40AF] bg-white py-3 text-sm font-black text-[#1E40AF] active:scale-[0.99] transition"
        >
          Mostrar mais atendimentos ({Math.min(visibleCount, total)}/{total})
        </button>
      )}
    </div>
  );
}
