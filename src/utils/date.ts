export function formatDateBr(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function isToday(iso: string): boolean {
  const today = new Date();
  const d = new Date(`${iso}T00:00:00`);
  return d.toDateString() === today.toDateString();
}

export function isYesterday(iso: string): boolean {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const d = new Date(`${iso}T00:00:00`);
  return d.toDateString() === yesterday.toDateString();
}

export function groupHeader(iso: string): string {
  const br = formatDateBr(iso);
  if (isToday(iso)) return `Hoje — ${br}`;
  if (isYesterday(iso)) return `Ontem — ${br}`;
  return br;
}

/** Data local atual (YYYY-MM-DD) — nunca UTC, para não virar o dia à noite no Brasil. */
export function nowISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Hora local atual (HH:mm). */
export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const HHMM = /^\d{2}:\d{2}$/;

/**
 * Duração em minutos entre início e término (HH:mm).
 * Se o término for menor que o início, entende que virou a madrugada (+24h).
 * Retorna null se algum dos horários estiver vazio/inválido.
 */
export function durationMinutes(start: string, end: string): number | null {
  if (!HHMM.test(start) || !HHMM.test(end)) return null;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return diff;
}

/** Soma `delta` dias a uma data ISO local (YYYY-MM-DD), sem cair em fuso UTC. */
export function addDaysISO(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/**
 * Tempo decorrido desde a data/hora do registro até agora, em linguagem simples:
 * "agora mesmo", "há 45min", "há 2h30min", "há 1 dia e 3h", "há 4 dias".
 * Vazio se a data/hora forem inválidas; "agendado" se estiver no futuro.
 */
export function elapsedLabel(dateISO: string, timeHHmm: string, now: Date = new Date()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return '';
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = /^\d{2}:\d{2}$/.test(timeHHmm) ? timeHHmm.split(':').map(Number) : [0, 0];
  const diffMin = Math.floor((now.getTime() - new Date(y, m - 1, d, hh, mm).getTime()) / 60000);
  if (diffMin < 0) return 'agendado';
  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin}min`;
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) {
    const rest = diffMin % 60;
    return rest > 0 ? `há ${hours}h${rest}min` : `há ${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const restH = hours % 24;
  const dayTxt = days === 1 ? 'há 1 dia' : `há ${days} dias`;
  return restH > 0 ? `${dayTxt} e ${restH}h` : dayTxt;
}

/** Duração formatada: "45min", "1h", "1h30". Vazia quando não calculável. */
export function formatDuration(start: string, end: string): string {
  const m = durationMinutes(start, end);
  if (m === null) return '';
  if (m === 0) return '0min';
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (h === 0) return `${min}min`;
  if (min === 0) return `${h}h`;
  return `${h}h${String(min).padStart(2, '0')}`;
}
