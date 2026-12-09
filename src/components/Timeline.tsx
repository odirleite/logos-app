import type { Entry } from '../types';
import { isToday, isYesterday, formatDateBr } from '../utils/date';
import EntryCard from './EntryCard';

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
  if (groups.length === 0) {
    return (
      <div className="px-4 py-20 text-center">
        <div className="text-6xl mb-4" aria-hidden="true">🧭</div>
        <p className="text-lg font-black text-white">Nada por aqui… ainda!</p>
        <p className="mt-1.5 text-sm font-semibold text-violet-100/70">
          Nenhum atendimento encontrado neste filtro.
        </p>
        {onNew && (
          <button
            onClick={onNew}
            className="mt-6 rounded-full bg-gradient-to-r from-orange-500 via-pink-600 to-violet-600 px-6 py-3.5 text-sm font-black text-white shadow-[0_10px_24px_rgba(217,70,239,0.5)] hover:brightness-110 active:scale-95 transition animate-fab"
          >
            🚀 Criar meu primeiro registro
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {groups.map(([date, items]) => (
        <section key={date}>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 min-w-0">
              <span className="flex-shrink-0 h-[3px] w-7 rounded-full bg-gradient-to-r from-amber-400 to-pink-500" />
              <span className="text-[13px] font-black text-white uppercase tracking-wide truncate">{headerFor(date)}</span>
            </h3>
            <span className="shrink-0 rounded-full bg-white/15 border border-white/20 px-2.5 py-1 text-[11px] font-extrabold text-amber-100">
              🧰 {items.length} {items.length === 1 ? 'atendimento' : 'atendimentos'}
            </span>
          </div>
          <div className="space-y-3">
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
    </div>
  );
}
