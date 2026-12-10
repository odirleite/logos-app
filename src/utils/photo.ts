/**
 * Comprime a foto da etiqueta (série/patrimônio) para caber com folga no
 * localStorage: redimensiona para no máximo 720px no maior lado e codifica
 * em JPEG 0.68 (≈50–120 KB); se ainda ficar grande, tenta 560px @ 0.5.
 * Retorna uma dataURL pronta para salvar junto ao registro/backup.
 */
export async function compressPhoto(file: File): Promise<string> {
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

    let out = attempt(720, 0.68);
    if (out.length > 350_000) out = attempt(560, 0.5);
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
