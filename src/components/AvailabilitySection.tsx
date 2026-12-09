import { useMemo } from 'react';
import type { Entry } from '../types';
import { elapsedLabel } from '../utils/date';
import { availabilityEntries, buildAvailabilityText } from '../utils/stats';
import { copyText } from '../utils/clipboard';
import EntryCard from './EntryCard';

interface AvailabilitySectionProps {
  entries: Entry[];
  onEdit: (entry: Entry) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCopy: (entry: Entry) => void;
  confirmId: string | null;
  onConclude: (entry: Entry) => void;
  onAwaitPart: (entry: Entry) => void;
  onToast: (msg: string) => void;
}

/**
 * Seção de monitoramento das OS paradas por indisponibilidade do setor
 * (ex.: equipamento em leito de isolamento). Lista da mais antiga para a
 * mais recente, com tempo de espera e atalhos para liberar a OS.
 */
export default function AvailabilitySection({
  entries,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCopy,
  confirmId,
  onConclude,
  onAwaitPart,
  onToast,
}: AvailabilitySectionProps) {
  const lista = useMemo(() => availabilityEntries(entries), [entries]);

  const copyList = async () => {
    if (lista.length === 0) {
      onToast('🎉 Nenhuma OS aguardando disponibilidade!');
      return;
    }
    const ok = await copyText(buildAvailabilityText(entries));
    onToast(ok ? '🛏️ Lista de monitoramento copiada!' : '😕 Não foi possível copiar.');
  };

  return (
    <div className="animate-card-in space-y-4">
      {/* Cabeçalho da seção */}
      <section className="rounded-3xl bg-gradient-to-r from-[#475569] to-[#0F172A] p-4 shadow-[0_12px_28px_rgba(15,23,42,0.3)]">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="" className="h-12 w-12 shrink-0 rounded-[14px] ring-2 ring-white/50" width={48} height={48} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-black leading-tight text-white">🛏️ Ag. Disponibilidade do Setor</h2>
            <p className="mt-0.5 text-xs font-semibold leading-snug text-[#E2E8F0]">
              Equipamentos em leito de isolamento ou setores que ainda não podem receber o atendimento 🚫
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-[#0F172A]">
            🧰 {lista.length} OS monitorada(s)
          </span>
          <button
            onClick={copyList}
            className="ml-auto rounded-full bg-[#1E40AF] px-4 py-2 text-xs font-black text-white shadow-[0_6px_14px_rgba(30,64,175,0.5)] hover:bg-white hover:text-[#0F172A] active:scale-95 transition"
          >
            📋 Copiar lista
          </button>
        </div>
      </section>

      {lista.length === 0 ? (
        <div className="px-4 py-16 text-center">
          <div className="mb-4 text-6xl" aria-hidden="true">🎉</div>
          <p className="text-lg font-black text-[#0F172A]">Nenhuma OS aguardando disponibilidade!</p>
          <p className="mx-auto mt-1.5 max-w-xs text-sm font-semibold text-[#475569]">
            Quando um equipamento estiver em isolamento ou o setor não puder atender, registre com o
            status <b>🛏️ Ag. Disponibilidade Setor</b> — ele aparece aqui para você monitorar.
          </p>
        </div>
      ) : (
        <>
          <p className="px-1 text-[11px] font-bold text-[#475569]">
            ⏰ Ordenado das OS mais antigas (maior espera) para as mais novas. Liberou o setor? Um toque em
            <b> “✅ Setor liberou — Concluir”</b> resolve.
          </p>
          <div className="space-y-3">
            {lista.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                onEdit={onEdit}
                onRequestDelete={onRequestDelete}
                onConfirmDelete={onConfirmDelete}
                onCopy={onCopy}
                confirmId={confirmId}
                ageLabel={elapsedLabel(entry.date, entry.time)}
                onConclude={onConclude}
                onAwaitPart={onAwaitPart}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
