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
  externalCount,
  persistStatus,
  onBackupOpen,
}: HeaderProps) {
  const pill = (active: boolean, activeCls: string) =>
    `px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition active:scale-95 ${
      active ? activeCls : 'border-white/20 bg-white/5 text-violet-100/80 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-gradient-to-r from-violet-950/95 via-fuchsia-950/90 to-violet-950/95 backdrop-blur-md px-4 pb-3 pt-3">
      <div className="mx-auto max-w-md w-full">
        {/* Marca */}
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-pink-500 to-violet-600 text-xl shadow-[0_6px_16px_rgba(217,70,239,0.45)] rotate-[-4deg]">
            📋
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] font-black leading-none tracking-tight text-white">
              Log<span className="text-amber-400">OS</span> <span className="text-base">🛠️</span>
            </h1>
            <p className="mt-1 text-[11px] font-semibold text-violet-200/70">Seu diário técnico de campo ✨</p>
          </div>
        </div>

        {/* Busca rápida */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fuchsia-300 size-5 shrink-0" />
          <input
            className="w-full pl-11 pr-10 py-3 rounded-full border-2 border-white/15 bg-white/10 text-white text-sm placeholder:text-violet-200/50 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
            placeholder="🔎 Buscar OS, setor, equipamento, série…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              onClick={onSearchClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-200 hover:text-white"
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
            className={pill(filter === 'todos', 'border-transparent bg-white text-violet-900 shadow-[0_4px_12px_rgba(255,255,255,0.35)]')}
          >
            🌈 Todos
          </button>
          <button
            onClick={() => onFilterChange('pendentes')}
            className={pill(filter === 'pendentes', 'border-transparent bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-[0_4px_12px_rgba(245,158,11,0.5)]')}
          >
            ⏳ Aguardando Peça ({pendingCount})
          </button>
          <button
            onClick={() => onFilterChange('externos')}
            className={pill(filter === 'externos', 'border-transparent bg-gradient-to-r from-cyan-400 to-sky-600 text-white shadow-[0_4px_12px_rgba(6,182,212,0.5)]')}
          >
            🚑 Externos ({externalCount})
          </button>
        </div>

        {/* Status de persistência + backup */}
        <div className="flex flex-wrap items-center gap-2">
          <PersistenceBadge status={persistStatus} inline />
          <button
            onClick={onBackupOpen}
            className="ml-auto px-3.5 py-2 rounded-full border-2 border-white/20 bg-white/10 text-xs font-extrabold text-white hover:bg-white/20 active:scale-95 transition flex items-center gap-1.5"
          >
            💾 <FileText size={14} className="shrink-0" /> Backup
          </button>
        </div>
      </div>
    </header>
  );
}
