import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Plus } from 'lucide-react';
import type { Entry, EntryFilter, EntryStatus, Note } from './types';
import { loadEntries, saveEntries, normalizeEntry, loadNotes, saveNotes, normalizeNote } from './storage';
import { usePersistence } from './hooks/usePersistence';
import { nowISO, formatDateBr, formatDuration } from './utils/date';
import { uuid } from './utils/id';
import { copyText, formatOsCopy } from './utils/clipboard';
import Header from './components/Header';
import Timeline from './components/Timeline';
import EntryForm, { type EntryFormValues } from './components/EntryForm';
import BackupDrawer from './components/BackupDrawer';
import Reports from './components/Reports';
import InstallBanner from './components/InstallBanner';
import AvailabilitySection from './components/AvailabilitySection';
import NotesSection from './components/NotesSection';
import type { NoteFormValues } from './components/NoteForm';
import Toast from './components/Toast';

type View = 'registros' | 'disponibilidade' | 'notas' | 'relatorios';

export default function App() {
  const [entries, setEntries] = useState<Entry[]>(() => loadEntries());
  const [notes, setNotes] = useState<Note[]>(() => loadNotes());
  const persistStatus = usePersistence();

  const [openForm, setOpenForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<EntryFilter>('todos');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [view, setView] = useState<View>('registros');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editingEntry = entries.find((e) => e.id === editingId) || null;

  // Persistência reativa imediata no localStorage (chave versionada)
  useEffect(() => {
    const ok = saveEntries(entries);
    if (!ok) setToast('💾 Sem espaço no aparelho — exporte um backup e remova fotos antigas.');
  }, [entries]);

  useEffect(() => {
    const ok = saveNotes(notes);
    if (!ok) setToast('💾 Sem espaço para as fotos das anotações — exporte um backup.');
  }, [notes]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  }, []);

  const pendingCount = entries.filter((e) => e.status === 'aguardando_peca').length;
  const availabilityCount = entries.filter((e) => e.status === 'aguardando_disponibilidade').length;
  const externalCount = entries.filter((e) => e.serviceType === 'externo').length;
  const today = nowISO();
  const todayEntries = entries.filter((e) => e.date === today);
  const pendingEntries = entries.filter((e) => e.status === 'aguardando_peca');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    let list = entries;
    if (q) {
      list = list.filter(
        (e) =>
          e.osNumber.toLowerCase().includes(q) ||
          e.sector.toLowerCase().includes(q) ||
          e.equipment.toLowerCase().includes(q) ||
          e.serialNumber.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.externalPlace.toLowerCase().includes(q)
      );
    }
    if (filter === 'pendentes') list = list.filter((e) => e.status === 'aguardando_peca');
    if (filter === 'disponibilidade') list = list.filter((e) => e.status === 'aguardando_disponibilidade');
    if (filter === 'externos') list = list.filter((e) => e.serviceType === 'externo');
    return [...list].sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, search, filter]);

  // Agrupamento por data (decrescente)
  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const e of filtered) {
      const arr = map.get(e.date) || [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return [...map.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const handleSave = useCallback(
    (values: EntryFormValues) => {
      if (editingEntry) {
        setEntries((prev) =>
          prev.map((e) => (e.id === editingEntry.id ? { ...editingEntry, ...values } : e))
        );
      } else {
        setEntries((prev) => [
          { id: uuid(), ...values, createdAt: Date.now() },
          ...prev,
        ]);
      }
      setEditingId(null);
      setOpenForm(false);
    },
    [editingEntry]
  );

  // Exclusão em 2 toques: 1º arma "Confirmar?" (expira em 4s), 2º exclui.
  const handleRequestDelete = useCallback((id: string) => {
    setConfirmDeleteId(id);
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    confirmTimer.current = setTimeout(() => setConfirmDeleteId(null), 4000);
  }, []);

  const handleConfirmDelete = useCallback((id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setConfirmDeleteId(null);
  }, []);

  // Atalhos da seção de monitoramento: libera a OS sem abrir o formulário.
  const handleSetStatus = useCallback(
    (id: string, status: EntryStatus) => {
      setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      showToast(
        status === 'concluido'
          ? '✅ Setor liberou — atendimento concluído!'
          : '⏳ Movido para aguardando peça'
      );
    },
    [showToast]
  );

  const openNew = useCallback(() => {
    setEditingId(null);
    setOpenForm(true);
  }, []);

  const relatorioLine = useCallback((e: Entry, comData: boolean) => {
    const dur = formatDuration(e.time, e.endTime);
    const clock = e.endTime ? `${e.time}→${e.endTime}` : e.time;
    const tipo = e.serviceType === 'externo' ? ` | 🚑 Externo${e.externalPlace ? ` em ${e.externalPlace}` : ''}` : '';
    const durTxt = dur && dur !== '0min' ? ` (${dur})` : '';
    const dataTxt = comData ? `${formatDateBr(e.date)} ` : '';
    return `- ${dataTxt}${clock}${durTxt} | ${e.sector} | ${e.equipment} | OS: ${e.osNumber || 'S/N'} | NS: ${e.serialNumber || 'N/I'}${tipo} | ${e.description}`;
  }, []);

  const copyOs = useCallback(
    async (entry: Entry) => {
      const ok = await copyText(formatOsCopy(entry));
      showToast(ok ? '🎉 Copiado!' : '😕 Não foi possível copiar.');
    },
    [showToast]
  );

  const copyToday = useCallback(async () => {
    if (todayEntries.length === 0) {
      showToast('☀️ Sem atendimentos hoje.');
      return;
    }
    const lines = todayEntries.map((e) => relatorioLine(e, false));
    const ok = await copyText(`*LogOS — Resumo do Dia — ${formatDateBr(today)}*\n${lines.join('\n')}`);
    showToast(ok ? '☀️ Resumo do dia copiado!' : '😕 Não foi possível copiar.');
  }, [todayEntries, today, showToast, relatorioLine]);

  const copyPending = useCallback(async () => {
    if (pendingEntries.length === 0) {
      showToast('🎉 Sem pendências!');
      return;
    }
    const lines = pendingEntries.map((e) => relatorioLine(e, true));
    const ok = await copyText(`*LogOS — Pendências de Peça (${pendingEntries.length})*\n${lines.join('\n')}`);
    showToast(ok ? '⏳ Pendências copiadas!' : '😕 Não foi possível copiar.');
  }, [pendingEntries, showToast, relatorioLine]);

  const handleSaveNote = useCallback((values: NoteFormValues, existingId: string | null) => {
    if (existingId) {
      setNotes((prev) => prev.map((n) => (n.id === existingId ? { ...n, title: values.title, photos: values.photos } : n)));
    } else {
      setNotes((prev) => [
        { id: uuid(), title: values.title, photos: values.photos, date: nowISO(), createdAt: Date.now() },
        ...prev,
      ]);
    }
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const exportBackup = useCallback(() => {
    const data = { version: '1' as const, entries, notes };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logos-backup-${nowISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 Backup exportado!');
  }, [entries, notes, showToast]);

  const importBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string);
          const raw: unknown[] = Array.isArray(parsed) ? parsed : parsed?.entries;
          if (!Array.isArray(raw)) throw new Error('schema inválido');

          const valid: Entry[] = [];
          const seen = new Set<string>();
          for (const r of raw as Record<string, unknown>[]) {
            if (!r || typeof r.id !== 'string' || seen.has(r.id)) continue;
            if (
              r.status !== 'concluido' &&
              r.status !== 'aguardando_peca' &&
              r.status !== 'aguardando_disponibilidade' &&
              r.status !== 'servico_externo'
            )
              continue;
            if (typeof r.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) continue;
            if (typeof r.time !== 'string' || !/^\d{2}:\d{2}$/.test(r.time)) continue;
            seen.add(r.id);
            // normalizeEntry preenche padrões de backups antigos
            // (serviceType/externalPlace/endTime ausentes).
            valid.push(normalizeEntry(r));
          }

          // Anotações do backup (backups antigos não têm o campo: fica vazio)
          const rawNotes: unknown[] = Array.isArray(parsed?.notes) ? parsed.notes : [];
          const seenNotes = new Set<string>();
          const validNotes: Note[] = [];
          for (const r of rawNotes as Record<string, unknown>[]) {
            if (!r || typeof r.id !== 'string' || seenNotes.has(r.id)) continue;
            seenNotes.add(r.id);
            validNotes.push(normalizeNote(r));
          }
          const addedNotes = validNotes.filter((n) => !notes.some((x) => x.id === n.id));
          if (addedNotes.length > 0) setNotes((prev) => [...prev, ...addedNotes]);

          setEntries((prev) => {
            const existing = new Set(prev.map((e) => e.id));
            const added = valid.filter((e) => !existing.has(e.id));
            // Mescla sem duplicar IDs; toast usa a contagem real mesclada.
            setTimeout(
              () =>
                showToast(
                  `🎉 ${added.length} registro(s) e ${addedNotes.length} anotação(ões) importadas!`
                ),
              0
            );
            return [...prev, ...added];
          });
        } catch {
          showToast('😕 Falha ao importar backup.');
        }
      };
      reader.readAsText(file);
    },
    [showToast, notes]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        search={search}
        onSearchChange={setSearch}
        onSearchClear={() => setSearch('')}
        filter={filter}
        onFilterChange={setFilter}
        pendingCount={pendingCount}
        availabilityCount={availabilityCount}
        externalCount={externalCount}
        persistStatus={persistStatus}
        onBackupOpen={() => setBackupOpen(true)}
      />
      {/* Instalação como aplicativo (some quando já instalado) */}
      <InstallBanner />

      {/* Navegação entre seções */}
      <nav className="mx-auto flex w-full max-w-md gap-2 px-4 pt-3" aria-label="Seções do aplicativo">
        <button
          onClick={() => setView('registros')}
          className={`flex-1 rounded-full py-3 text-xs sm:text-sm font-black border-2 transition active:scale-95 ${
            view === 'registros'
              ? 'border-transparent bg-[#0F172A] text-white shadow-[0_8px_18px_rgba(15,23,42,0.35)]'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          📋 Registros
        </button>
        <button
          onClick={() => setView('disponibilidade')}
          className={`flex-1 rounded-full py-3 text-xs sm:text-sm font-black border-2 transition active:scale-95 ${
            view === 'disponibilidade'
              ? 'border-transparent bg-[#475569] text-white shadow-[0_8px_18px_rgba(71,85,105,0.45)]'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          🛏️ Ag. Setor {availabilityCount > 0 ? `(${availabilityCount})` : ''}
        </button>
        <button
          onClick={() => setView('notas')}
          className={`flex-1 rounded-full py-3 text-xs sm:text-sm font-black border-2 transition active:scale-95 ${
            view === 'notas'
              ? 'border-transparent bg-gradient-to-r from-[#1E40AF] to-[#475569] text-white shadow-[0_8px_18px_rgba(30,64,175,0.4)]'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          📝 Notas {notes.length > 0 ? `(${notes.length})` : ''}
        </button>
        <button
          onClick={() => setView('relatorios')}
          className={`flex-1 rounded-full py-3 text-xs sm:text-sm font-black border-2 transition active:scale-95 ${
            view === 'relatorios'
              ? 'border-transparent bg-[#1E40AF] text-white shadow-[0_8px_18px_rgba(30,64,175,0.4)]'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          📊 Relatórios {entries.length > 0 ? `(${entries.length})` : ''}
        </button>
      </nav>

      <main className="flex-1 overflow-y-auto p-4 pb-28 max-w-md w-full mx-auto">
        {view === 'registros' ? (
          <Timeline
            groups={groups}
            onEdit={(entry) => {
              setEditingId(entry.id);
              setOpenForm(true);
            }}
            onRequestDelete={handleRequestDelete}
            onConfirmDelete={handleConfirmDelete}
            onCopy={copyOs}
            confirmId={confirmDeleteId}
            onNew={openNew}
          />
        ) : view === 'disponibilidade' ? (
          <AvailabilitySection
            entries={entries}
            onEdit={(entry) => {
              setEditingId(entry.id);
              setOpenForm(true);
            }}
            onRequestDelete={handleRequestDelete}
            onConfirmDelete={handleConfirmDelete}
            onCopy={copyOs}
            confirmId={confirmDeleteId}
            onConclude={(entry) => handleSetStatus(entry.id, 'concluido')}
            onAwaitPart={(entry) => handleSetStatus(entry.id, 'aguardando_peca')}
            onToast={showToast}
          />
        ) : view === 'notas' ? (
          <NotesSection notes={notes} onSaveNote={handleSaveNote} onDeleteNote={handleDeleteNote} onToast={showToast} />
        ) : (
          <Reports entries={entries} onToast={showToast} />
        )}
      </main>

      {/* FAB "+ Novo Registro" — gradiente vibrante e pulso suave: impossível ignorar 🚀 */}
      {(view === 'registros' || view === 'disponibilidade') && (
      <button
        className="animate-fab fixed bottom-5 right-4 z-50 flex h-16 items-center gap-2 px-6 rounded-full bg-gradient-to-r from-[#1E40AF] to-[#0F172A] text-white text-base font-black shadow-[0_14px_30px_rgba(30,64,175,0.45)] ring-2 ring-white/80 hover:brightness-125 active:scale-90 transition"
        onClick={openNew}
        aria-label="Novo Registro"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25">
          <Plus size={22} strokeWidth={3} />
        </span>
        ✨ Novo Registro
      </button>
      )}

      <EntryForm open={openForm} onClose={() => setOpenForm(false)} onSave={handleSave} entry={editingEntry} entries={entries} />

      <BackupDrawer
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        onCopyToday={copyToday}
        onCopyPending={copyPending}
        onExport={exportBackup}
        onImport={importBackup}
        todayEntries={todayEntries}
        pendingEntries={pendingEntries}
      />

      <Toast msg={toast} />
    </div>
  );
}
