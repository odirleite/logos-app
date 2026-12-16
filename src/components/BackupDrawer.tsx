import { useState } from 'react';
import { X } from 'lucide-react';
import type { Entry } from '../types';
import pkg from '../../package.json';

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
    'w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border-2 text-sm font-extrabold transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-[#0F172A]/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-[#E2E8F0] bg-white p-5 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.45)]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black text-[#0F172A]">💾 Backup &amp; Relatório</h2>
          <button type="button" onClick={onClose} className="rounded-full bg-[#E2E8F0] p-1.5 text-[#0F172A] hover:bg-[#1E40AF] hover:text-white" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3">
          <button onClick={onCopyToday} disabled={todayEntries.length === 0} className={`${row} border-transparent bg-[#1E40AF] text-white shadow-[0_6px_16px_rgba(30,64,175,0.35)] hover:bg-[#0F172A]`}>
            <span>☀️ Copiar Resumo do Dia</span>
            <span className="text-[11px] font-bold bg-white/25 rounded-full px-2 py-0.5">{todayEntries.length} item(ns)</span>
          </button>

          <button onClick={onCopyPending} disabled={pendingEntries.length === 0} className={`${row} border-[#475569] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E2E8F0]`}>
            <span>⏳ Copiar Pendências (Aguardando Peça)</span>
            <span className="text-[11px] font-bold bg-[#E2E8F0] text-[#475569] rounded-full px-2 py-0.5">{pendingEntries.length} item(ns)</span>
          </button>

          <div className="h-[3px] rounded-full bg-gradient-to-r from-[#1E40AF] to-[#475569] my-1" />

          <button onClick={onExport} className={`${row} border-transparent bg-[#0F172A] text-white shadow-[0_6px_16px_rgba(15,23,42,0.35)] hover:bg-[#1E40AF]`}>
            <span>⬇️ Exportar Backup (.json)</span>
            <span className="text-[10px] font-bold bg-white/25 rounded-full px-2 py-0.5">logos-backup-AAAA-MM-DD.json</span>
          </button>

          <label className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border-2 border-dashed border-[#1E40AF]/50 bg-[#F8FAFC] text-sm font-extrabold text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A] transition cursor-pointer active:scale-[0.99]">
            <span>⬆️ Importar Backup (.json)</span>
            <input type="file" accept=".json,application/json" className="sr-only" onChange={handleImport} />
            {imported && <span className="text-[10px] text-[#1E40AF] font-bold max-w-[140px] truncate">✅ {imported}</span>}
          </label>
        </div>

        <p className="mt-4 text-[11px] font-semibold text-[#475569] leading-relaxed">
          ☀️ O resumo e ⏳ as pendências são copiados em texto pronto para colar no WhatsApp ou relatório de turno
          (já incluem horário de término e 🚑 serviços externos). 💾 O backup inclui registros e 📝 anotações com fotos, valida o schema e mescla por ID sem duplicar.
        </p>
        <p className="mt-3 text-center text-[10px] font-bold text-[#475569]/60">
          LogOS v{pkg.version} 📱 — se o visual parecer antigo, feche o app por completo e abra de novo.
        </p>
      </div>
    </div>
  );
}
