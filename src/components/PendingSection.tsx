import { memo, useMemo, useState } from 'react';
import type { Entry } from '../types';
import { elapsedLabel } from '../utils/date';
import { buildPendingText, pendingStats } from '../utils/stats';
import { copyText } from '../utils/clipboard';
import EntryCard from './EntryCard';

interface PendingSectionProps {
  entries: Entry[];
  onEdit: (entry: Entry) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCopy: (entry: Entry) => void;
  confirmId: string | null;
  onConclude: (entry: Entry) => void;
  onAwaitPart: (entry: Entry) => void;
  onReturnExternal: (entry: Entry) => void;
  onToast: (msg: string) => void;
}

const PAGE_SIZE = 20;

/** Aba Pendências: reúne todas as OS abertas, da mais antiga para a mais recente. */
function PendingSection({
  entries,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCopy,
  confirmId,
  onConclude,
  onAwaitPart,
  onReturnExternal,
  onToast,
}: PendingSectionProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const stats = useMemo(() => pendingStats(entries), [entries]);
  const visible = stats.entries.slice(0, visibleCount);

  const copyList = async () => {
    if (stats.total === 0) {
      onToast('🎉 Nenhuma pendência por aqui!');
      return;
    }
    const ok = await copyText(buildPendingText(entries));
    onToast(ok ? '⏳ Lista de pendências copiada!' : '😕 Não foi possível copiar.');
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[#0F172A] p-4">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="" className="h-12 w-12 shrink-0 rounded-[14px] ring-2 ring-white/50" width={48} height={48} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-black leading-tight text-white">⏳ Pendências</h2>
            <p className="mt-0.5 text-xs font-semibold leading-snug text-[#E2E8F0]">
              Tudo que ainda está aberto: peça, disponibilidade do setor ou serviço externo 🧭
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-[#0F172A]">
            🧰 {stats.total} aberta(s)
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-black text-white ring-1 ring-white/30">
            ⏳ Peça ({stats.aguardandoPeca})
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-black text-white ring-1 ring-white/30">
            🛏️ Setor ({stats.agDisponibilidade})
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-black text-white ring-1 ring-white/30">
            🚑 Externo ({stats.servicoExterno})
          </span>
          <button
            onClick={copyList}
            className="ml-auto rounded-full bg-[#1E40AF] px-4 py-2 text-xs font-black text-white ring-1 ring-white/40 hover:text-[#0F172A] active:scale-95 transition"
          >
            📋 Copiar lista
          </button>
        </div>
      </section>

      {stats.total === 0 ? (
        <div className="px-4 py-16 text-center">
          <div className="mb-4 text-6xl" aria-hidden="true">🎉</div>
          <p className="text-lg font-black text-[#0F172A]">Nenhuma pendência por aqui!</p>
          <p className="mx-auto mt-1.5 max-w-xs text-sm font-semibold text-[#475569]">
            Quando uma OS ficar aguardando peça, disponibilidade do setor ou serviço externo, ela aparece nesta aba
            para você monitorar — e sai da tela inicial.
          </p>
        </div>
      ) : (
        <>
          <p className="px-1 text-[11px] font-bold text-[#475569]">
            ⏰ Ordenado das OS mais antigas para as mais novas. Ao concluir, a OS volta para a tela Registros ✅
          </p>

          <div className="space-y-2.5">
            {visible.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                onEdit={onEdit}
                onRequestDelete={onRequestDelete}
                onConfirmDelete={onConfirmDelete}
                onCopy={onCopy}
                confirmId={confirmId}
                ageLabel={elapsedLabel(entry.date, entry.time)}
                onConclude={entry.status === 'aguardando_disponibilidade' ? onConclude : undefined}
                onReturnExternal={entry.status === 'servico_externo' ? onReturnExternal : undefined}
                onAwaitPart={entry.status === 'aguardando_disponibilidade' ? onAwaitPart : undefined}
              />
            ))}
          </div>

          {visibleCount < stats.total && (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="w-full rounded-2xl border-2 border-[#1E40AF] bg-white py-3 text-sm font-black text-[#1E40AF] active:scale-[0.99] transition"
            >
              Mostrar mais pendências ({Math.min(visibleCount, stats.total)}/{stats.total})
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default memo(PendingSection);
