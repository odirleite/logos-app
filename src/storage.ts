import type { Entry, CardColorKey } from './types';
import { CARD_COLORS } from './types';

const STORAGE_KEY = 'logos_entries_v1';

/**
 * Normaliza registros legados (backups/dados salvos antes dos campos
 * serviceType/externalPlace/endTime existirem), preenchendo os padrões.
 */
export function normalizeEntry(raw: Partial<Entry> & Record<string, unknown>): Entry {
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    id: str(raw.id),
    osNumber: str(raw.osNumber),
    status:
      raw.status === 'aguardando_peca' ||
      raw.status === 'aguardando_disponibilidade' ||
      raw.status === 'servico_externo'
        ? raw.status
        : 'concluido',
    serviceType: raw.serviceType === 'externo' ? 'externo' : 'interno',
    externalPlace: str(raw.externalPlace),
    date: str(raw.date),
    time: str(raw.time),
    endTime: typeof raw.endTime === 'string' && /^\d{2}:\d{2}$/.test(raw.endTime) ? raw.endTime : '',
    sector: str(raw.sector),
    equipment: str(raw.equipment),
    serialNumber: str(raw.serialNumber),
    description: str(raw.description),
    cardColor: (Object.keys(CARD_COLORS) as CardColorKey[]).includes(raw.cardColor as CardColorKey)
      ? (raw.cardColor as CardColorKey)
      : '',
    photo:
      typeof raw.photo === 'string' &&
      /^data:image\/(jpeg|png|webp);base64,/.test(raw.photo) &&
      raw.photo.length < 2_000_000
        ? raw.photo
        : '',
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  };
}

export function loadEntries(): Entry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((e) => normalizeEntry(e as Record<string, unknown>));
  } catch {
    return [];
  }
}

export function saveEntries(entries: Entry[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (err) {
    console.error('[LogOS] Falha ao persistir no localStorage (quota excedida?)', err);
    return false;
  }
}
