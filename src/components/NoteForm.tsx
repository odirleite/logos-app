import { useState, useCallback } from 'react';
import { X, ArrowUp, ArrowDown, Camera, Images } from 'lucide-react';
import type { Note, NotePhoto } from '../types';
import { compressPhoto } from '../utils/photo';
import { uuid } from '../utils/id';

export interface NoteFormValues {
  title: string;
  photos: NotePhoto[];
}

interface NoteFormProps {
  /** Anotação em edição; null = nova */
  note: Note | null;
  onClose: () => void;
  onSave: (values: NoteFormValues) => void;
}

const MAX_PHOTOS = 15;

export default function NoteForm({ note, onClose, onSave }: NoteFormProps) {
  const [title, setTitle] = useState(note?.title ?? '');
  const [photos, setPhotos] = useState<NotePhoto[]>(() => note?.photos.map((p) => ({ ...p })) ?? []);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const isEdit = note !== null;

  const addFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const incoming = [...files].filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      setError('😕 Nenhuma imagem válida selecionada.');
      return;
    }
    setError('');
    setPhotos((prev) => {
      const room = MAX_PHOTOS - prev.length;
      if (incoming.length > room) {
        setError(`⚠️ Máximo de ${MAX_PHOTOS} fotos por anotação — ${incoming.length - room} ficaram de fora.`);
      }
      return prev;
    });
    const toAdd = incoming.slice(0, MAX_PHOTOS);
    for (let i = 0; i < toAdd.length; i++) {
      setBusy(`⏳ Otimizando foto ${i + 1}/${toAdd.length}…`);
      try {
        const dataUrl = await compressPhoto(toAdd[i]);
        setPhotos((prev) => (prev.length >= MAX_PHOTOS ? prev : [...prev, { id: uuid(), photo: dataUrl, caption: '' }]));
      } catch {
        setError('😕 Não consegui usar uma das imagens — tente outra foto.');
      }
    }
    setBusy('');
  }, []);

  const move = (index: number, dir: -1 | 1) => {
    setPhotos((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const invalid = photos.length === 0 || busy !== '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    onSave({
      title: title.trim().toUpperCase(),
      photos: photos.map((p) => ({ ...p, caption: p.caption.trim().toUpperCase() })),
    });
  };

  const inputCls =
    'w-full py-2.5 px-3 rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] text-sm uppercase placeholder:text-[#475569]/60 focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25';
  const labelCls = 'text-[11px] font-extrabold text-[#475569] uppercase tracking-wider';

  return (
    <form onSubmit={handleSubmit} className="animate-card-in space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black text-[#0F172A]">{isEdit ? '✏️ Editar Anotação' : '📝 Nova Anotação'}</h2>
        <span className="rounded-full bg-[#E2E8F0] px-3 py-1 text-[11px] font-black text-[#0F172A]">
          🖼️ {photos.length}/{MAX_PHOTOS} foto(s)
        </span>
      </div>

      {/* Título */}
      <div className="space-y-1.5">
        <label className={labelCls} htmlFor="noteTitle">🏷️ Título (opcional)</label>
        <input
          id="noteTitle"
          className={inputCls}
          placeholder="Ex: Vistoria UTI — leito 12"
          value={title}
          onChange={(e) => setTitle(e.target.value.toUpperCase())}
        />
      </div>

      {/* Adicionar fotos */}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#1E40AF] py-3.5 text-sm font-black text-white shadow-[0_8px_18px_rgba(30,64,175,0.35)] active:scale-[0.98] transition">
          <Camera size={19} /> Tirar foto
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => addFiles(e.target.files)} />
        </label>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-[#1E40AF]/50 bg-[#1E40AF]/5 py-3.5 text-sm font-black text-[#1E40AF] active:scale-[0.98] transition">
          <Images size={19} /> Várias da galeria
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} />
        </label>
      </div>
      {busy && <p className="text-xs font-bold text-[#1E40AF]">{busy}</p>}
      {error && <p className="text-xs font-bold text-[#475569]">{error}</p>}

      {/* Fotos com descrição abaixo de cada uma */}
      {photos.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-[#E2E8F0] bg-white px-4 py-10 text-center">
          <div className="mb-2 text-4xl" aria-hidden="true">📸</div>
          <p className="text-sm font-black text-[#0F172A]">Nenhuma foto ainda</p>
          <p className="mt-1 text-xs font-semibold text-[#475569]">Tire fotos na hora ou escolha várias da galeria — cada uma ganha sua descrição abaixo dela 👇</p>
        </div>
      ) : (
        <div className="space-y-4">
          {photos.map((item, i) => (
            <div key={item.id} className="animate-card-in overflow-hidden rounded-3xl border-2 border-[#E2E8F0] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
              <div className="relative">
                <img
                  src={item.photo}
                  alt={`Foto ${i + 1} da anotação`}
                  className="max-h-52 w-full bg-[#F8FAFC] object-contain"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-[#0F172A]/85 px-2.5 py-1 text-[10px] font-black text-white">
                  FOTO {i + 1}/{photos.length}
                </span>
                <button
                  type="button"
                  onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== item.id))}
                  className="absolute right-2.5 top-2.5 rounded-full bg-[#0F172A] p-2 text-white shadow-lg active:scale-90 transition"
                  aria-label={`Remover foto ${i + 1}`}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="space-y-1.5 p-3">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569]" htmlFor={`caption-${item.id}`}>
                  📝 Descrição desta foto
                </label>
                <textarea
                  id={`caption-${item.id}`}
                  rows={2}
                  className={`${inputCls} resize-none leading-relaxed`}
                  placeholder="Breve descrição… (o que é, onde, estado)"
                  value={item.caption}
                  onChange={(e) =>
                    setPhotos((prev) => prev.map((p) => (p.id === item.id ? { ...p, caption: e.target.value.toUpperCase() } : p)))
                  }
                />
                <div className="flex gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    className="flex items-center gap-1 rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-black text-[#475569] disabled:opacity-40 active:scale-95 transition"
                  >
                    <ArrowUp size={13} /> Subir
                  </button>
                  <button
                    type="button"
                    disabled={i === photos.length - 1}
                    onClick={() => move(i, 1)}
                    className="flex items-center gap-1 rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-black text-[#475569] disabled:opacity-40 active:scale-95 transition"
                  >
                    <ArrowDown size={13} /> Descer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {invalid && photos.length === 0 && (
        <p className="text-[11px] font-bold text-[#475569]">⚠️ Adicione pelo menos 1 foto para salvar a anotação.</p>
      )}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-2xl border-2 border-[#E2E8F0] bg-white py-3 text-sm font-extrabold text-[#475569] hover:text-[#0F172A] transition active:scale-[0.98]"
        >
          ↩️ Cancelar
        </button>
        <button
          type="submit"
          disabled={invalid}
          className={`flex-[2] rounded-2xl py-3 text-sm font-black text-white transition active:scale-[0.98] ${
            invalid
              ? 'bg-[#E2E8F0] text-[#475569]/60 cursor-not-allowed'
              : 'bg-gradient-to-r from-[#1E40AF] to-[#0F172A] shadow-[0_8px_20px_rgba(30,64,175,0.4)] hover:brightness-125'
          }`}
        >
          {isEdit ? '💾 Salvar Alterações' : '🚀 Salvar Anotação'}
        </button>
      </div>
    </form>
  );
}
