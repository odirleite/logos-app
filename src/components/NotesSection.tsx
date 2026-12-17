import { memo, useMemo, useState } from 'react';
import { FileText, Pencil, Trash2 } from 'lucide-react';
import type { Note } from '../types';
import { formatDateBr } from '../utils/date';
import { noteDisplayTitle, notesPdfFilename, shareOrDownloadPdf } from '../utils/pdf';
import NoteForm, { type NoteFormValues } from './NoteForm';

interface NotesSectionProps {
  notes: Note[];
  onSaveNote: (values: NoteFormValues, existingId: string | null) => void;
  onDeleteNote: (id: string) => void;
  onToast: (msg: string) => void;
}

/**
 * Seção de anotações com fotos: lista com capa/contagem, criar/editar
 * (várias fotos, descrição abaixo de cada uma) e exportação em PDF
 * com compartilhamento nativo (WhatsApp, e-mail…) ou download.
 */
function NotesSection({ notes, onSaveNote, onDeleteNote, onToast }: NotesSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);

  const sorted = useMemo(() => [...notes].sort((a, b) => b.createdAt - a.createdAt), [notes]);
  const visibleNotes = sorted.slice(0, visibleCount);

  const handleSave = (values: NoteFormValues) => {
    onSaveNote(values, editing?.id ?? null);
    setEditing(null);
    setFormOpen(false);
    onToast(editing ? '💾 Anotação atualizada!' : '📝 Anotação salva!');
  };

  const handleExport = async (targets: Note[], key: string) => {
    setExporting(key);
    try {
      const result = await shareOrDownloadPdf(targets, notesPdfFilename(targets));
      if (result === 'shared') onToast('📤 PDF pronto para enviar!');
      else if (result === 'downloaded') onToast('📄 PDF baixado — envie pelo WhatsApp/e-mail!');
    } catch {
      onToast('😕 Não consegui gerar o PDF.');
    } finally {
      setExporting(null);
    }
  };

  if (formOpen) {
    return (
      <NoteForm
        note={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <section className="rounded-3xl bg-[#1E40AF] p-4">
        <h2 className="text-[17px] font-black leading-tight text-white">📝 Anotações com Fotos</h2>
        <p className="mt-0.5 text-xs font-semibold leading-snug text-[#E2E8F0]">
          Várias fotos por anotação, cada uma com sua descrição — e PDF pronto pra enviar pelo WhatsApp/e-mail 📤
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-[#0F172A]">
            🗂️ {notes.length} anotação(ões) · 🖼️ {notes.reduce((a, n) => a + n.photos.length, 0)} foto(s)
          </span>
          {notes.length > 0 && (
            <button
              onClick={() => handleExport(sorted, 'all')}
              disabled={exporting !== null}
              className="ml-auto rounded-full bg-white px-4 py-2 text-xs font-black text-[#0F172A] hover:bg-[#E2E8F0] active:scale-95 transition disabled:opacity-60"
            >
              {exporting === 'all' ? '⏳ Gerando PDF…' : '📄 Exportar tudo em PDF'}
            </button>
          )}
        </div>
      </section>

      {sorted.length === 0 ? (
        <div className="px-4 py-14 text-center">
          <div className="mb-4 text-6xl" aria-hidden="true">📸</div>
          <p className="text-lg font-black text-[#0F172A]">Nenhuma anotação ainda</p>
          <p className="mx-auto mt-1.5 max-w-xs text-sm font-semibold text-[#475569]">
            Fotografe etiquetas, equipamentos e vistorias — com uma breve descrição embaixo de cada foto.
          </p>
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="mt-6 rounded-full bg-[#1E40AF] px-6 py-3.5 text-sm font-black text-white active:scale-95 transition"
          >
            📸 Criar primeira anotação
          </button>
        </div>
      ) : (
        <>
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1E40AF]/50 bg-[#1E40AF]/5 py-3.5 text-sm font-black text-[#1E40AF] hover:bg-[#1E40AF]/10 active:scale-[0.99] transition"
          >
            ➕ Nova anotação com fotos
          </button>

          <div className="space-y-3">
            {visibleNotes.map((note) => {
              const cover = note.photos[0];
              const rest = note.photos.slice(1, 4);
              const extra = note.photos.length - 1 - rest.length;
              const confirmando = confirmDeleteId === note.id;
              return (
                <article
                  key={note.id}
                  className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
                >
                  <div className="flex items-start justify-between gap-2 p-3.5 pb-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-black uppercase text-[#0F172A]">{noteDisplayTitle(note)}</h3>
                      <p className="mt-0.5 text-xs font-bold text-[#475569]">
                        📅 {formatDateBr(note.date)} · 🖼️ {note.photos.length} foto(s)
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#E2E8F0] px-2.5 py-1 text-[10px] font-black text-[#0F172A]">
                      {new Date(note.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {cover && (
                    <div className="px-3.5">
                      <img src={cover.photo} alt="Primeira foto da anotação" loading="lazy" decoding="async" className="h-32 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] object-cover" />
                      {cover.caption && (
                        <p className="mt-1.5 line-clamp-2 text-xs font-semibold uppercase text-[#475569]">📝 {cover.caption}</p>
                      )}
                    </div>
                  )}

                  {rest.length > 0 && (
                    <div className="flex gap-2 px-3.5 pt-2">
                      {rest.map((p) => (
                        <img
                          key={p.id}
                          src={p.photo}
                          alt="Foto da anotação"
                          loading="lazy"
                          decoding="async"
                          className="h-16 w-16 shrink-0 rounded-xl border border-[#E2E8F0] object-cover"
                        />
                      ))}
                      {extra > 0 && (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-[#475569] bg-[#475569] text-xs font-black text-white">
                          +{extra}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 p-3.5">
                    <button
                      onClick={() => handleExport([note], note.id)}
                      disabled={exporting !== null}
                      className="flex flex-1 min-w-[150px] items-center justify-center gap-1.5 rounded-2xl bg-[#1E40AF] py-2.5 text-xs font-black text-white active:scale-[0.98] transition disabled:opacity-60"
                    >
                      <FileText size={15} />
                      {exporting === note.id ? '⏳ Gerando PDF…' : '📄 PDF / Enviar'}
                    </button>
                    <button
                      onClick={() => {
                        setEditing(note);
                        setFormOpen(true);
                      }}
                      className="flex items-center gap-1.5 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#0F172A] hover:border-[#475569] active:scale-[0.98] transition"
                    >
                      <Pencil size={15} /> Editar
                    </button>
                    {confirmando ? (
                      <button
                        onClick={() => {
                          onDeleteNote(note.id);
                          setConfirmDeleteId(null);
                          onToast('🗑️ Anotação excluída');
                        }}
                        className="rounded-2xl bg-[#0F172A] px-3.5 py-2.5 text-xs font-black text-white active:scale-[0.98] transition"
                      >
                        🔥 Confirmar?
                      </button>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(note.id)}
                        className="flex items-center gap-1.5 rounded-2xl border-2 border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A] active:scale-[0.98] transition"
                      >
                        <Trash2 size={15} /> Excluir
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {visibleCount < sorted.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + 12)}
              className="w-full rounded-2xl border-2 border-[#1E40AF] bg-white py-3 text-sm font-black text-[#1E40AF] active:scale-[0.99] transition"
            >
              Mostrar mais anotações ({Math.min(visibleCount, sorted.length)}/{sorted.length})
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default memo(NotesSection);
