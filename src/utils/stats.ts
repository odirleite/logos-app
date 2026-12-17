import type { Entry } from '../types';
import { STATUS_LABEL } from '../types';
import { nowISO, addDaysISO, formatDateBr, durationMinutes, elapsedLabel } from './date';

export type ReportPeriod = 'semana' | 'mes' | 'tudo';

export const PERIOD_LABEL: Record<ReportPeriod, string> = {
  semana: 'Últimos 7 dias',
  mes: 'Este mês',
  tudo: 'Todo o histórico',
};

/** Filtra os atendimentos pelo período do relatório (comparando a data local). */
export function filterByPeriod(entries: Entry[], period: ReportPeriod, today: string = nowISO()): Entry[] {
  if (period === 'tudo') return entries;
  if (period === 'mes') {
    const month = today.slice(0, 7);
    return entries.filter((e) => e.date.startsWith(month));
  }
  const start = addDaysISO(today, -6);
  return entries.filter((e) => e.date >= start && e.date <= today);
}

/** Intervalo [início, fim] em texto BR do período, para o cabeçalho do relatório. */
export function periodRangeLabel(entries: Entry[], period: ReportPeriod, today: string = nowISO()): string {
  if (period === 'semana') return `${formatDateBr(addDaysISO(today, -6))} a ${formatDateBr(today)}`;
  if (period === 'mes') return formatDateBr(`${today.slice(0, 7)}-01`).slice(0, 5) + '/' + today.slice(0, 4) + ` (até ${formatDateBr(today)})`;
  if (entries.length === 0) return '—';
  const dates = entries.map((e) => e.date).sort();
  return `${formatDateBr(dates[0])} a ${formatDateBr(dates[dates.length - 1])}`;
}

export function countBy(entries: Entry[], field: 'sector' | 'equipment'): { label: string; count: number }[] {
  const freq = new Map<string, number>();
  for (const e of entries) {
    const v = e[field].trim() || '—';
    freq.set(v, (freq.get(v) || 0) + 1);
  }
  return [...freq.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export interface DayCount {
  date: string; // YYYY-MM-DD
  count: number;
}

/** Contagem de atendimentos por dia nos últimos `n` dias (inclui hoje), do mais antigo ao recente. */
export function lastNDays(entries: Entry[], n: number, today: string = nowISO()): DayCount[] {
  const days: DayCount[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = addDaysISO(today, -i);
    days.push({ date, count: entries.filter((e) => e.date === date).length });
  }
  return days;
}

/** Minutos trabalhados (soma início→término dos serviços que têm término informado). */
export function totalDurationMinutes(entries: Entry[]): number {
  let total = 0;
  for (const e of entries) {
    const m = durationMinutes(e.time, e.endTime);
    if (m !== null) total += m;
  }
  return total;
}

export function entriesWithDuration(entries: Entry[]): number {
  return entries.filter((e) => durationMinutes(e.time, e.endTime) !== null).length;
}

/** Formata um acumulado de minutos: "45min", "12h", "12h30". */
export function formatMinutesTotal(min: number): string {
  if (min <= 0) return '0min';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

/** Texto pronto do relatório do período, formatado para WhatsApp/turno. */
export function buildReportText(entries: Entry[], period: ReportPeriod, today: string = nowISO()): string {
  const total = entries.length;
  const concluidos = entries.filter((e) => e.status === 'concluido').length;
  const pendentes = entries.filter((e) => e.status === 'aguardando_peca');
  const disponibilidade = entries.filter((e) => e.status === 'aguardando_disponibilidade');
  const servicoExterno = entries.filter((e) => e.status === 'servico_externo');
  const externos = entries.filter((e) => e.serviceType === 'externo');
  const tempoMin = totalDurationMinutes(entries);
  const pct = total > 0 ? Math.round((concluidos / total) * 100) : 0;

  const linhas: string[] = [
    `*LogOS — Relatório (${PERIOD_LABEL[period]})*`,
    `📅 ${periodRangeLabel(entries, period, today)}`,
    `🧰 Total: ${total} atendimento(s)`,
    `✅ Concluídos: ${concluidos} (${pct}%)`,
    `⏳ Aguardando peça: ${pendentes.length}`,
    `🛏️ Ag. disponibilidade do setor: ${disponibilidade.length}`,
    `🚑 Em serviço externo: ${servicoExterno.length}`,
    `🚑 Externos (tipo): ${externos.length}`,
    `⏱️ Tempo em serviço: ${formatMinutesTotal(tempoMin)}`,
  ];

  const topSetores = countBy(entries, 'sector').slice(0, 5);
  if (topSetores.length > 0) {
    linhas.push('', '📍 Top setores:');
    topSetores.forEach((s, i) => linhas.push(`${i + 1}. ${s.label} — ${s.count}`));
  }

  const topEquip = countBy(entries, 'equipment').slice(0, 5);
  if (topEquip.length > 0) {
    linhas.push('', '🔧 Top equipamentos:');
    topEquip.forEach((s, i) => linhas.push(`${i + 1}. ${s.label} — ${s.count}`));
  }

  if (pendentes.length > 0) {
    linhas.push('', '⏳ Pendências:');
    for (const e of pendentes) {
      const clock = e.endTime ? `${e.time}→${e.endTime}` : e.time;
      const tipo = e.serviceType === 'externo' ? ` | 🚑 ${e.externalPlace || 'Externo'}` : '';
      linhas.push(`- ${formatDateBr(e.date)} ${clock} | ${e.sector} | ${e.equipment} | NS: ${e.serialNumber || 'N/I'}${tipo} | ${e.description}`);
    }
  }

  if (disponibilidade.length > 0) {
    linhas.push('', '🛏️ Ag. Disponibilidade do Setor:');
    for (const e of disponibilidade) {
      const tipo = e.serviceType === 'externo' ? ` | 🚑 ${e.externalPlace || 'Externo'}` : '';
      linhas.push(`- ${formatDateBr(e.date)} ${e.time} | ${e.sector} | ${e.equipment} | OS: ${e.osNumber || 'S/N'} | NS: ${e.serialNumber || 'N/I'}${tipo} | ${e.description}`);
    }
  }

  if (servicoExterno.length > 0) {
    linhas.push('', '🚑 Serviços Externos:');
    for (const e of servicoExterno) {
      const local = e.externalPlace ? ` | Local: ${e.externalPlace}` : '';
      linhas.push(`- ${formatDateBr(e.date)} ${e.time} | ${e.sector} | ${e.equipment} | OS: ${e.osNumber || 'S/N'} | NS: ${e.serialNumber || 'N/I'}${local} | ${e.description}`);
    }
  }

  return linhas.join('\n');
}

export const OPEN_STATUSES: Entry['status'][] = [
  'aguardando_peca',
  'aguardando_disponibilidade',
  'servico_externo',
];

export function isPendingEntry(entry: Entry): boolean {
  return entry.status !== 'concluido';
}

/** Todas as OS pendentes/abertas, da mais antiga para a mais recente (ordem de monitoramento). */
export function pendingEntries(entries: Entry[]): Entry[] {
  return entries
    .filter(isPendingEntry)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`) || a.createdAt - b.createdAt);
}

export function pendingStats(entries: Entry[]) {
  const lista = pendingEntries(entries);
  return {
    entries: lista,
    total: lista.length,
    aguardandoPeca: lista.filter((e) => e.status === 'aguardando_peca').length,
    agDisponibilidade: lista.filter((e) => e.status === 'aguardando_disponibilidade').length,
    servicoExterno: lista.filter((e) => e.status === 'servico_externo').length,
  };
}

/** Lista copiável geral de pendências, da mais antiga para a mais recente. */
export function buildPendingText(entries: Entry[], now: Date = new Date()): string {
  const lista = pendingEntries(entries);
  const linhas = [`*LogOS — Pendências (${lista.length})*`];

  for (const e of lista) {
    const espera = elapsedLabel(e.date, e.time, now);
    const tipo =
      e.status === 'servico_externo'
        ? ` | 🚑 Serviço Externo${e.externalPlace ? ` — ${e.externalPlace}` : ''}`
        : e.serviceType === 'externo'
          ? ` | 🚑 Externo${e.externalPlace ? ` — ${e.externalPlace}` : ''}`
          : '';
    linhas.push(
      `- [${STATUS_LABEL[e.status]}] OS: ${e.osNumber || 'S/N'} | ${formatDateBr(e.date)} ${e.time}${espera ? ` (${espera})` : ''} | ${e.sector} | ${e.equipment} | NS: ${e.serialNumber || 'N/I'}${tipo} | ${e.description}`
    );
  }

  return linhas.join('\n');
}

/** OS com status "aguardando_disponibilidade", da mais antiga para a mais recente (ordem de monitoramento). */
export function availabilityEntries(entries: Entry[]): Entry[] {
  return entries
    .filter((e) => e.status === 'aguardando_disponibilidade')
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`) || a.createdAt - b.createdAt);
}

/** Lista copiável de monitoramento: equipamentos parados aguardando disponibilidade do setor. */
export function buildAvailabilityText(entries: Entry[], now: Date = new Date()): string {
  const lista = availabilityEntries(entries);
  const linhas = [`*LogOS — Ag. Disponibilidade do Setor (${lista.length})*`];
  for (const e of lista) {
    const espera = elapsedLabel(e.date, e.time, now);
    const tipo = e.serviceType === 'externo' ? ` | 🚑 ${e.externalPlace || 'Externo'}` : '';
    linhas.push(
      `- OS: ${e.osNumber || 'S/N'} | ${formatDateBr(e.date)} ${e.time}${espera ? ` (${espera})` : ''} | ${e.sector} | ${e.equipment} | NS: ${e.serialNumber || 'N/I'}${tipo} | ${e.description}`
    );
  }
  return linhas.join('\n');
}

function csvCell(v: string): string {
  return `"${String(v).replace(/"/g, '""')}"`;
}

/** CSV (separador `;` + BOM UTF-8, abre certo no Excel PT-BR) de todos os atendimentos. */
export function entriesToCsv(entries: Entry[]): string {
  const header = ['Data', 'Início', 'Término', 'Duração', 'Status', 'Tipo', 'Local externo', 'Nº OS', 'Setor', 'Equipamento', 'Série/Patrimônio', 'Descrição'];
  const rows = entries.map((e) => {
    const min = durationMinutes(e.time, e.endTime);
    const dur = min !== null && min > 0 ? formatMinutesTotal(min) : '';
    return [
      formatDateBr(e.date),
      e.time,
      e.endTime,
      dur,
      STATUS_LABEL[e.status],
      e.serviceType === 'externo' ? 'Externo' : 'Interno',
      e.serviceType === 'externo' ? e.externalPlace : '',
      e.osNumber,
      e.sector,
      e.equipment,
      e.serialNumber,
      e.description,
    ].map(csvCell).join(';');
  });
  return '﻿' + [header.map(csvCell).join(';'), ...rows].join('\n');
}
