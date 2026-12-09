import { useState } from 'react';
import { X } from 'lucide-react';
import type { Entry } from '../types';

interface BackupDrawerProps {
  open: boolean;
  onClose: () => void;
  onCopyToday: () => void;
  onCopyPending: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  todayEntries: Entry[];
  pendingEntries: Entry[];
}

export default function BackupDrawer({ open, onClose, onCopyToday, onCopyPending, onExport, onImport, todayEntries, pendingEntries }: BackupDrawerProps) {
  const [imported, setImported] = useState<string | null>(null);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onImport(file);
    e.target.value = '';
    setImported(file.name);
    setTimeout(() => setImported(null), 2500);
  };

  if (!open) return null;

  const row =
    'w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border-2 text-sm font-extrabold text-white transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-violet-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-white/15 bg-[#251448] p-5 shadow-[0_25px_60px_-12px_rgba(217,70,239,0.45)]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black text-white">💾 Backup &amp; Relatório</h2>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-1.5 text-violet-100 hover:bg-white/20 hover:text-white" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3">
          <button onClick={onCopyToday} disabled={todayEntries.length === 0} className={`${row} border-transparent bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-[0_6px_16px_rgba(192,38,211,0.4)] hover:brightness-110`}>
            <span>☀️ Copiar Resumo do Dia</span>
            <span className="text-[11px] font-bold bg-white/25 rounded-full px-2 py-0.5">{todayEntries.length} item(ns)</span>
          </button>

          <button onClick={onCopyPending} disabled={pendingEntries.length === 0} className={`${row} border-amber-300/50 bg-amber-400/15 text-amber-100 hover:bg-amber-400/25`}>
            <span>⏳ Copiar Pendências (Aguardando Peça)</span>
            <span className="text-[11px] font-bold bg-amber-400/30 rounded-full px-2 py-0.5">{pendingEntries.length} item(ns)</span>
          </button>

          <div className="h-[3px] rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 my-1" />

          <button onClick={onExport} className={`${row} border-transparent bg-gradient-to-r from-emerald-400 to-green-600 shadow-[0_6px_16px_rgba(16,185,129,0.4)] hover:brightness-110`}>
            <span>⬇️ Exportar Backup (.json)</span>
            <span className="text-[10px] font-bold bg-white/25 rounded-full px-2 py-0.5">logos-backup-AAAA-MM-DD.json</span>
          </button>

          <label className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border-2 border-dashed border-cyan-300/50 bg-cyan-400/10 text-sm font-extrabold text-cyan-100 hover:bg-cyan-400/20 transition cursor-pointer active:scale-[0.99]">
            <span>⬆️ Importar Backup (.json)</span>
            <input type="file" accept=".json,application/json" className="sr-only" onChange={handleImport} />
            {imported && <span className="text-[10px] text-emerald-200 font-bold max-w-[140px] truncate">✅ {imported}</span>}
          </label>
        </div>

        <p className="mt-4 text-[11px] font-semibold text-violet-100/60 leading-relaxed">
          ☀️ O resumo e ⏳ as pendências são copiados em texto pronto para colar no WhatsApp ou relatório de turno
          (já incluem horário de término e 🚑 serviços externos). 💾 O backup valida o schema e mescla por ID sem duplicar.
        </p>
      </div>
    </div>
  );
}
