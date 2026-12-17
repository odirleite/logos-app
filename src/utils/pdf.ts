import type { Note } from '../types';
import { formatDateBr } from './date';

export function noteDisplayTitle(note: Note): string {
  return note.title.trim() || `Anotação ${formatDateBr(note.date)}`;
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function notesPdfFilename(notes: Note[]): string {
  if (notes.length === 1) {
    const slug = slugify(noteDisplayTitle(notes[0]));
    return `logos-${slug || 'anotacao'}-${notes[0].date}.pdf`;
  }
  const today = new Date().toISOString().slice(0, 10);
  return `logos-anotacoes-${today}.pdf`;
}

const MARGIN = 14;
const PAGE_W = 210;
const PAGE_H = 297;
const CONTENT_W = PAGE_W - MARGIN * 2;
const TOP = 16;
const BOTTOM = 284;

function hhmm(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

type JsPdfInstance = InstanceType<(typeof import('jspdf'))['jsPDF']>;

/** Gera o PDF (Blob) com as anotações: título, data e cada foto com sua descrição abaixo. */
async function buildNotesPdf(notes: Note[]): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc: JsPdfInstance = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  let y = TOP;

  // Cabeçalho do documento (primeira página)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_W, 24, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('LogOS — Anotações', MARGIN, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Gerado em ${formatDateBr(new Date().toISOString().slice(0, 10))} às ${hhmm(Date.now())} · ${notes.length} anotação(ões)`, MARGIN, 18.5);
  y = 32;

  const newPage = () => {
    doc.addPage();
    y = TOP;
  };

  notes.forEach((note, noteIdx) => {
    if (y > 250) newPage();

    // Título da anotação
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(30, 64, 175);
    const titleLines = doc.splitTextToSize(noteDisplayTitle(note), CONTENT_W) as string[];
    titleLines.forEach((line) => {
      doc.text(line, MARGIN, y + 5);
      y += 7;
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${formatDateBr(note.date)} · ${hhmm(note.createdAt)} · ${note.photos.length} foto(s)`, MARGIN, y + 2);
    y += 6;
    doc.setDrawColor(30, 64, 175);
    doc.setLineWidth(0.6);
    doc.line(MARGIN, y, MARGIN + CONTENT_W, y);
    y += 6;

    note.photos.forEach((item, i) => {
      let imgW = CONTENT_W;
      let imgH = 60;
      let format = 'JPEG';
      let valid = true;
      try {
        format = item.photo.startsWith('data:image/png')
          ? 'PNG'
          : item.photo.startsWith('data:image/webp')
            ? 'WEBP'
            : 'JPEG';
        const props = doc.getImageProperties(item.photo);
        imgW = CONTENT_W;
        imgH = (imgW * props.height) / props.width;
        if (imgH > 118) {
          imgH = 118;
          imgW = (imgH * props.width) / props.height;
        }
      } catch {
        valid = false;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      const caption = item.caption.trim() || '(sem descrição)';
      doc.setFontSize(11);
      const captionLines = doc.splitTextToSize(caption, CONTENT_W) as string[];
      const needed = 6 + imgH + 3 + captionLines.length * 5 + 8;
      if (y + needed > BOTTOM) newPage();

      doc.setFontSize(10);
      doc.text(`Foto ${i + 1}/${note.photos.length}`, MARGIN, y + 4);
      y += 7;

      if (valid) {
        doc.addImage(item.photo, format, MARGIN + (CONTENT_W - imgW) / 2, y, imgW, imgH);
      } else {
        doc.setFillColor(226, 232, 240);
        doc.rect(MARGIN, y, CONTENT_W, 30, 'F');
        doc.text('(foto indisponível)', MARGIN + 4, y + 17);
        imgH = 30;
      }
      y += imgH + 4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      captionLines.forEach((line) => {
        doc.text(line, MARGIN, y + 4);
        y += 5;
      });
      y += 5;
    });

    y += 6;
    if (noteIdx < notes.length - 1 && y > 240) newPage();
  });

  // Rodapé com numeração em todas as páginas
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`LogOS — Anotações · página ${i} de ${totalPages}`, PAGE_W / 2, PAGE_H - 8, { align: 'center' });
  }

  return doc.output('blob');
}

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Exporta as anotações em PDF: usa a folha de compartilhamento nativa
 * (WhatsApp, e-mail etc.) quando disponível; senão, baixa o arquivo.
 */
export async function shareOrDownloadPdf(notes: Note[], filename: string): Promise<ShareResult> {
  const blob = await buildNotesPdf(notes);
  const file = new File([blob], filename, { type: 'application/pdf' });

  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'LogOS — Anotações' });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // qualquer outra falha de compartilhamento cai para o download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
