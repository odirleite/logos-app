import { Search, X, FileText } from 'lucide-react';
import type { PersistStatus, EntryFilter } from '../types';
import PersistenceBadge from './PersistenceBadge';

interface HeaderProps {
  search: string;
  onSearchChange: (v: string) => void;
  onSearchClear: () => void;
  filter: EntryFilter;
  onFilterChange: (v: EntryFilter) => void;
  pendingCount: number;
  availabilityCount: number;
  externalCount: number;
  persistStatus: PersistStatus;
  onBackupOpen: () => void;
}

export default function Header({
  search,
  onSearchChange,
  onSearchClear,
  filter,
  onFilterChange,
  pendingCount,
  availabilityCount,
  externalCount,
  persistStatus,
  onBackupOpen,
}: HeaderProps) {
  const pill = (active: boolean, activeCls: string) =>
    `px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition active:scale-95 ${
      active ? activeCls : 'border-white/30 bg-white/10 text-[#E2E8F0] hover:bg-white/20 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#1E40AF] bg-gradient-to-r from-[#0F172A] to-[#1E40AF] px-4 pb-3 pt-3 shadow-[0_8px_20px_rgba(15,23,42,0.25)]">
      <div className="mx-auto max-w-md w-full">
        {/* Marca */}
        <div className="mb-3 flex items-center gap-3">
          <img
            src="/logo.svg"
            alt="LogOS"
            className="h-11 w-11 shrink-0 rounded-[13px] shadow-[0_6px_16px_rgba(255,255,255,0.25)] ring-2 ring-white/60 rotate-[-4deg]"
            width={44}
            height={44}
          />
          <div className="min-w-0">
            <h1 className="text-[22px] font-black leading-none tracking-tight text-white">
              Log<span className="text-[#F8FAFC]">OS</span> <span className="text-base">🛠️</span>
            </h1>
            <p className="mt-1 text-[11px] font-semibold text-[#E2E8F0]/80">Seu diário técnico de campo ✨</p>
          </div>
        </div>

        {/* Busca rápida */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1E40AF] size-5 shrink-0" />
          <input
            className="w-full pl-11 pr-10 py-3 rounded-full border-2 border-white bg-white text-[#0F172A] text-sm uppercase placeholder:text-[#475569]/70 focus:border-[#1E40AF] focus:outline-none focus:ring-4 focus:ring-[#1E40AF]/30"
            placeholder="🔎 Buscar OS, setor, equipamento, série…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value.toUpperCase())}
          />
          {search && (
            <button
              onClick={onSearchClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
              aria-label="Limpar busca"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Pílulas de filtro */}
        <div className="mb-3 flex flex-wrap gap-2">
          <button
            onClick={() => onFilterChange('todos')}
            className={pill(filter === 'todos', 'border-white bg-white text-[#0F172A] shadow-[0_4px_12px_rgba(255,255,255,0.35)]')}
          >
            🌈 Todos
          </button>
          <button
            onClick={() => onFilterChange('pendentes')}
            className={pill(filter === 'pendentes', 'border-[#E2E8F0] bg-[#0F172A] text-white shadow-[0_4px_12px_rgba(15,23,42,0.6)]')}
          >
            ⏳ Aguardando Peça ({pendingCount})
          </button>
          <button
            onClick={() => onFilterChange('disponibilidade')}
            className={pill(filter === 'disponibilidade', 'border-[#E2E8F0] bg-[#475569] text-white shadow-[0_4px_12px_rgba(71,85,105,0.6)]')}
          >
            🛏️ Ag. Disponibilidade ({availabilityCount})
          </button>
          <button
            onClick={() => onFilterChange('externos')}
            className={pill(filter === 'externos', 'border-[#E2E8F0] bg-[#1E40AF] text-white shadow-[0_4px_12px_rgba(30,64,175,0.6)]')}
          >
            🚑 Externos ({externalCount})
          </button>
        </div>

        {/* Status de persistência + backup */}
        <div className="flex flex-wrap items-center gap-2">
          <PersistenceBadge status={persistStatus} inline />
          <button
            onClick={onBackupOpen}
            className="ml-auto px-3.5 py-2 rounded-full border-2 border-white/40 bg-white/10 text-xs font-extrabold text-white hover:bg-white/25 active:scale-95 transition flex items-center gap-1.5"
          >
            💾 <FileText size={14} className="shrink-0" /> Backup
          </button>
        </div>
      </div>
    </header>
  );
}
