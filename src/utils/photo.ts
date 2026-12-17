/**
 * Comprime a foto para caber com folga no localStorage. Por padrão usa
 * 560px no maior lado e JPEG 0.62 (normalmente 35–90 KB), suficiente para
 * leitura de etiqueta e boa aparência no PDF; se passar de ~230 KB,
 * tenta 440px @ 0.48. Retorna uma dataURL pronta para registro/backup.
 */
export type PhotoPurpose = 'label' | 'note';

export async function compressPhoto(file: File, purpose: PhotoPurpose = 'label'): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Não foi possível carregar a imagem'));
      img.src = url;
    });

    const attempt = (maxDim: number, quality: number): string => {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas indisponível');
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', quality);
    };

    let out = purpose === 'note' ? attempt(480, 0.58) : attempt(560, 0.62);
    if (out.length > (purpose === 'note' ? 170_000 : 230_000)) {
      out = purpose === 'note' ? attempt(380, 0.45) : attempt(440, 0.48);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
