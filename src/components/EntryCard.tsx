import { memo, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Entry } from '../types';
import { CARD_COLORS } from '../types';
import { formatDuration } from '../utils/date';

interface EntryCardProps {
  entry: Entry;
  onEdit: (entry: Entry) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCopy: (entry: Entry) => void;
  confirmId: string | null;
  /** Chip opcional de tempo de espera (ex.: seção de monitoramento) */
  ageLabel?: string;
  /** Atalhos rápidos opcionais (ex.: liberar setor na seção de monitoramento) */
  onConclude?: (entry: Entry) => void;
  onAwaitPart?: (entry: Entry) => void;
  /** Atalho para equipamentos que voltaram do serviço externo */
  onReturnExternal?: (entry: Entry) => void;
}

function EntryCard({ entry, onEdit, onRequestDelete, onConfirmDelete, onCopy, confirmId, ageLabel, onConclude, onAwaitPart, onReturnExternal }: EntryCardProps) {
  const isPending = entry.status === 'aguardando_peca';
  const isAvailability = entry.status === 'aguardando_disponibilidade';
  const isExternalStatus = entry.status === 'servico_externo';
  const isExternal = entry.serviceType === 'externo';
  const customColor = entry.cardColor ? CARD_COLORS[entry.cardColor] : null;
  const confirmando = confirmId === entry.id;
  const [copied, setCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const duration = formatDuration(entry.time, entry.endTime);

  const handleCopy = () => {
    onCopy(entry);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
    <div
      style={
        customColor
          ? {
              borderColor: `${customColor.hex}99`,
              borderLeftColor: customColor.hex,
              backgroundColor: `${customColor.hex}14`,
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-2xl border bg-white p-3 pl-3.5 ${
        isPending
          ? 'border-[#475569] border-l-4 border-l-[#0F172A]'
          : isAvailability
            ? 'border-[#475569]/70 border-l-4 border-l-dashed border-l-[#475569]'
            : isExternalStatus
              ? 'border-[#1E40AF]/60 border-l-4 border-l-[#1E40AF]'
              : 'border-[#E2E8F0] border-l-4 border-l-[#1E40AF]'
      }`}
    >
      {/* Linha superior: horário (início→término) • setor */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center rounded-full bg-[#E2E8F0] px-3 py-1.5 text-sm font-black text-[#0F172A]">
          🕘 {entry.time}
          {entry.endTime ? (
            <>
              {' → '}
              <span className="text-[#1E40AF]">{entry.endTime}</span>
            </>
          ) : null}
        </span>
        {duration && duration !== '0min' && (
          <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border-2 border-[#1E40AF]/40 px-2.5 py-1 text-xs font-extrabold text-[#1E40AF]">
            ⏱️ {duration}
          </span>
        )}
        {ageLabel && (
          <span className="inline-flex items-center rounded-full bg-[#E2E8F0] border-2 border-[#475569]/40 px-2.5 py-1 text-xs font-extrabold text-[#0F172A]">
            ⏰ {ageLabel}
          </span>
        )}
        <span className="min-w-0 truncate text-sm font-bold uppercase text-[#475569]">📍 {entry.sector}</span>
      </div>

      {/* Badges: pendência / externo / OS */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {isExternalStatus ? (
          <span className="inline-flex max-w-full items-center rounded-full bg-[#1E40AF] px-3 py-1.5 text-[11px] font-black uppercase text-white">
            🚑 Serviço Externo{entry.externalPlace ? <span className="ml-1 truncate font-bold">— {entry.externalPlace}</span> : null}
          </span>
        ) : (
          isExternal && (
            <span className="inline-flex max-w-full items-center rounded-full bg-[#1E40AF] px-3 py-1.5 text-[11px] font-black uppercase text-white">
              🚑 Externo{entry.externalPlace ? <span className="ml-1 truncate font-bold">— {entry.externalPlace}</span> : null}
            </span>
          )
        )}
        {isPending && (
          <span className="inline-flex items-center rounded-full bg-[#0F172A] px-3 py-1.5 text-[11px] font-black uppercase text-white">
            ⏳ Aguardando Peça
          </span>
        )}
        {isAvailability && (
          <span className="inline-flex items-center rounded-full bg-[#475569] px-3 py-1.5 text-[11px] font-black uppercase text-white">
            🛏️ Ag. Disponibilidade Setor
          </span>
        )}
        {entry.osNumber && (
          <span className="inline-flex items-center rounded-full border-2 border-[#1E40AF] bg-white px-3 py-1 text-[13px] font-black uppercase text-[#1E40AF]">
            🔢 OS #{entry.osNumber}
          </span>
        )}
      </div>

      {/* Equipamento + série */}
      <div className="mt-2 text-[17px] font-black uppercase leading-snug text-[#0F172A] break-words">
        🔧 {entry.equipment}
        {entry.serialNumber && (
          <span className="ml-2 inline-flex align-middle items-center rounded-full border-2 border-[#475569]/50 bg-[#F8FAFC] px-2.5 py-1 text-[13px] font-extrabold uppercase text-[#475569] whitespace-nowrap">
            🏷️ NS: {entry.serialNumber}
          </span>
        )}
      </div>

      <div className="mt-1 text-sm uppercase text-[#475569] break-words leading-snug">{entry.description || '—'}</div>

      {/* Foto da etiqueta (toque para ampliar) */}
      {entry.photo && (
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="mt-2 block w-full cursor-zoom-in active:scale-[0.99] transition"
          aria-label="Ampliar foto da etiqueta"
        >
          <img
            src={entry.photo}
            alt="📸 Foto da etiqueta (série/patrimônio)"
            loading="lazy"
            className="max-h-36 w-full rounded-xl border border-[#E2E8F0] bg-white object-contain"
          />
          <span className="mt-1 block text-[10px] font-bold text-[#475569]">🏷️ Etiqueta — toque para ampliar 🔍</span>
        </button>
      )}

      {/* Atalhos rápidos (aba Pendências) */}
      {(onConclude || onAwaitPart || onReturnExternal) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {onConclude && (
            <button
              onClick={() => onConclude(entry)}
              className="flex-1 min-w-[150px] rounded-xl border-2 border-[#1E40AF] bg-white px-2.5 py-2 text-[11px] font-black text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white active:scale-[0.98] transition"
            >
              ✅ {isAvailability ? 'Setor liberou — Concluir' : 'Equipamento voltou — Concluir'}
            </button>
          )}
          {onReturnExternal && (
            <button
              onClick={() => onReturnExternal(entry)}
              className="flex-1 min-w-[150px] rounded-xl border-2 border-[#1E40AF] bg-white px-2.5 py-2 text-[11px] font-black text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white active:scale-[0.98] transition"
            >
              ✅ Equipamento voltou — Concluir
            </button>
          )}
          {onAwaitPart && (
            <button
              onClick={() => onAwaitPart(entry)}
              className="flex-1 min-w-[150px] rounded-xl border-2 border-[#0F172A] bg-white px-2.5 py-2 text-[11px] font-black text-[#0F172A] hover:bg-[#0F172A] hover:text-white active:scale-[0.98] transition"
            >
              ⏳ Virou aguardando peça
            </button>
          )}
        </div>
      )}

      {/* Ações */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={handleCopy}
          className="flex-1 min-w-[124px] rounded-2xl bg-[#1E40AF] py-2.5 text-xs font-black text-white hover:bg-[#0F172A] active:scale-[0.98] transition flex items-center justify-center"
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
          className="rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#0F172A] hover:border-[#475569] active:scale-[0.98] transition"
        >
          ✏️ Editar
        </button>

        {confirmando ? (
          <button
            onClick={() => onConfirmDelete(entry.id)}
            className="rounded-2xl bg-[#0F172A] px-3.5 py-2.5 text-xs font-black text-white active:scale-[0.98] transition"
          >
            🔥 Confirmar?
          </button>
        ) : (
          <button
            onClick={() => onRequestDelete(entry.id)}
            className="rounded-2xl border-2 border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A] active:scale-[0.98] transition"
          >
            🗑️ Excluir
          </button>
        )}
      </div>
    </div>

    {/* Lightbox da foto da etiqueta */}
    {zoomed && entry.photo && (
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/92 p-4"
        onClick={() => setZoomed(false)}
        role="dialog"
        aria-modal="true"
        aria-label="Foto da etiqueta ampliada"
      >
        <button
          type="button"
          onClick={() => setZoomed(false)}
          className="absolute right-4 top-4 rounded-full bg-white p-2 text-[#0F172A] active:scale-90 transition"
          aria-label="Fechar foto"
        >
          <X size={20} />
        </button>
        <img
          src={entry.photo}
          alt="📸 Foto da etiqueta (série/patrimônio) ampliada"
          className="max-h-full max-w-full rounded-2xl object-contain"
        />
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-black text-[#0F172A]">
          🏷️ {entry.serialNumber ? `NS: ${entry.serialNumber} · ` : ''}{entry.equipment}
        </span>
      </div>
    )}
    </>
  );
}

export default memo(EntryCard);
