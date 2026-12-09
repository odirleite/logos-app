import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Entry } from '../types';
import { formatDuration } from '../utils/date';

interface EntryCardProps {
  entry: Entry;
  onEdit: (entry: Entry) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCopy: (entry: Entry) => void;
  confirmId: string | null;
}

export default function EntryCard({ entry, onEdit, onRequestDelete, onConfirmDelete, onCopy, confirmId }: EntryCardProps) {
  const isPending = entry.status === 'aguardando_peca';
  const isExternal = entry.serviceType === 'externo';
  const confirmando = confirmId === entry.id;
  const [copied, setCopied] = useState(false);
  const duration = formatDuration(entry.time, entry.endTime);

  const handleCopy = () => {
    onCopy(entry);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={`animate-card-in relative overflow-hidden rounded-3xl border-2 bg-white/[0.08] backdrop-blur-sm p-3.5 pl-4 shadow-[0_10px_24px_rgba(0,0,0,0.35)] ${
        isPending ? 'border-amber-300/60 border-l-8 border-l-amber-400' : 'border-white/15 border-l-8 border-l-emerald-400'
      }`}
    >
      {/* Linha superior: horário (início→término) • setor */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-black text-white">
          🕘 {entry.time}
          {entry.endTime ? (
            <>
              {' → '}
              <span className="text-amber-300">{entry.endTime}</span>
            </>
          ) : null}
        </span>
        {duration && duration !== '0min' && (
          <span className="inline-flex items-center rounded-full bg-emerald-400/25 border border-emerald-300/40 px-2 py-1 text-[10px] font-extrabold text-emerald-100">
            ⏱️ {duration}
          </span>
        )}
        <span className="min-w-0 truncate text-xs font-bold text-violet-100/90">📍 {entry.sector}</span>
      </div>

      {/* Badges: pendência / externo / OS */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {isExternal && (
          <span className="inline-flex max-w-full items-center rounded-full bg-gradient-to-r from-cyan-400 to-sky-600 px-2.5 py-1 text-[10px] font-black text-white shadow-[0_4px_10px_rgba(6,182,212,0.45)]">
            🚑 Externo{entry.externalPlace ? <span className="ml-1 truncate font-bold">— {entry.externalPlace}</span> : null}
          </span>
        )}
        {isPending && (
          <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-600 px-2.5 py-1 text-[10px] font-black text-white shadow-[0_4px_10px_rgba(245,158,11,0.45)]">
            ⏳ Aguardando Peça
          </span>
        )}
        {entry.osNumber && (
          <span className="inline-flex items-center rounded-full bg-emerald-400 px-2.5 py-1 text-[10px] font-black text-emerald-950">
            🔢 OS #{entry.osNumber}
          </span>
        )}
      </div>

      {/* Equipamento + série */}
      <div className="mt-2 text-[17px] font-black leading-snug text-white break-words">
        🔧 {entry.equipment}
        {entry.serialNumber && (
          <span className="ml-2 inline-flex align-middle items-center rounded-full border border-cyan-300/50 bg-cyan-400/15 px-2 py-0.5 text-[10px] font-extrabold text-cyan-100 whitespace-nowrap">
            🏷️ NS: {entry.serialNumber}
          </span>
        )}
      </div>

      <div className="mt-1 text-sm text-violet-50/85 break-words leading-snug">{entry.description || '—'}</div>

      {/* Ações */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={handleCopy}
          className="flex-1 min-w-[124px] rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-2.5 text-xs font-black text-white shadow-[0_6px_14px_rgba(192,38,211,0.4)] hover:brightness-110 active:scale-[0.98] transition flex items-center justify-center"
        >
          {copied ? (
            <>
              <Check size={16} className="mr-1.5" /> 🎉 Copiado!
            </>
          ) : (
            <>📋 Copiar OS</>
          )}
        </button>

        <button
          onClick={() => onEdit(entry)}
          className="rounded-2xl border-2 border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-extrabold text-white hover:bg-white/20 active:scale-[0.98] transition"
        >
          ✏️ Editar
        </button>

        {confirmando ? (
          <button
            onClick={() => onConfirmDelete(entry.id)}
            className="rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 px-3.5 py-2.5 text-xs font-black text-white shadow-[0_6px_14px_rgba(244,63,94,0.5)] active:scale-[0.98] transition"
          >
            🔥 Confirmar?
          </button>
        ) : (
          <button
            onClick={() => onRequestDelete(entry.id)}
            className="rounded-2xl border-2 border-rose-300/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-extrabold text-rose-100 hover:bg-rose-500/25 active:scale-[0.98] transition"
          >
            🗑️ Excluir
          </button>
        )}
      </div>
    </div>
  );
}
