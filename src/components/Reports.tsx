import { useMemo, useState } from 'react';
import type { Entry } from '../types';
import { nowISO } from '../utils/date';
import { copyText } from '../utils/clipboard';
import {
  type ReportPeriod,
  PERIOD_LABEL,
  filterByPeriod,
  countBy,
  lastNDays,
  totalDurationMinutes,
  entriesWithDuration,
  formatMinutesTotal,
  buildReportText,
  entriesToCsv,
} from '../utils/stats';

interface ReportsProps {
  entries: Entry[];
  onToast: (msg: string) => void;
}

const BAR_GRADIENTS = [
  'from-amber-400 to-orange-500',
  'from-pink-500 to-fuchsia-500',
  'from-violet-400 to-purple-600',
  'from-cyan-400 to-sky-600',
  'from-emerald-400 to-green-600',
];

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function weekdayShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

function Donut({ segments, centerTop, centerBottom }: {
  segments: { label: string; value: number; color: string }[];
  centerTop: string;
  centerBottom: string;
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[132px] w-[132px]">
        <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
          <circle cx="66" cy="66" r={R} fill="none" strokeWidth="20" stroke="rgba(255,255,255,0.10)" />
          {total > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((s) => {
                const len = (s.value / total) * C;
                const el = (
                  <circle
                    key={s.label}
                    cx="66"
                    cy="66"
                    r={R}
                    fill="none"
                    strokeWidth="20"
                    stroke={s.color}
                    strokeDasharray={`${Math.max(len - 3, 0)} ${C - len + 3}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += len;
                return el;
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black leading-none text-white">{centerTop}</span>
          <span className="mt-1 text-[10px] font-bold text-violet-100/70">{centerBottom}</span>
        </div>
      </div>
      <div className="mt-3 w-full space-y-1.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-xs">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="flex-1 truncate font-bold text-violet-50/90">{s.label}</span>
            <span className="font-black text-white">{s.value}</span>
            <span className="w-10 text-right font-bold text-violet-100/60">
              {total > 0 ? `${Math.round((s.value / total) * 100)}%` : '—'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Ranking({ title, items }: { title: string; items: { label: string; count: number }[] }) {
  const max = items[0]?.count ?? 0;
  return (
    <section className="rounded-3xl border-2 border-white/15 bg-white/[0.07] p-4">
      <h3 className="mb-3 text-sm font-black text-white">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs font-semibold text-violet-100/60">Sem dados neste período ainda 🌵</p>
      ) : (
        <div className="space-y-3">
          {items.slice(0, 5).map((item, i) => (
            <div key={item.label}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="min-w-0 truncate text-xs font-bold text-violet-50/90">
                  {i + 1}. {item.label}
                </span>
                <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-black text-amber-100">
                  {item.count}×
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${BAR_GRADIENTS[i % BAR_GRADIENTS.length]} transition-all`}
                  style={{ width: `${max > 0 ? Math.max((item.count / max) * 100, 6) : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Reports({ entries, onToast }: ReportsProps) {
  const [period, setPeriod] = useState<ReportPeriod>('semana');
  const today = nowISO();

  const inPeriod = useMemo(() => filterByPeriod(entries, period, today), [entries, period, today]);
  const days = useMemo(() => lastNDays(entries, 7, today), [entries, today]);

  const concluidos = inPeriod.filter((e) => e.status === 'concluido').length;
  const pendentes = inPeriod.filter((e) => e.status === 'aguardando_peca').length;
  const externos = inPeriod.filter((e) => e.serviceType === 'externo').length;
  const tempoTotal = totalDurationMinutes(inPeriod);
  const comDuracao = entriesWithDuration(inPeriod);
  const tempoMedio = comDuracao > 0 ? Math.round(tempoTotal / comDuracao) : 0;
  const maxDay = Math.max(...days.map((d) => d.count), 1);

  const copyReport = async () => {
    const ok = await copyText(buildReportText(inPeriod, period, today));
    onToast(ok ? '📄 Relatório copiado!' : '😕 Não foi possível copiar.');
  };

  const exportCsv = () => {
    const blob = new Blob([entriesToCsv(entries)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logos-relatorio-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('📊 CSV exportado!');
  };

  if (entries.length === 0) {
    return (
      <div className="px-4 py-20 text-center">
        <div className="mb-4 text-6xl" aria-hidden="true">📊</div>
        <p className="text-lg font-black text-white">Ainda sem dados para os gráficos…</p>
        <p className="mt-1.5 text-sm font-semibold text-violet-100/70">
          Registre alguns atendimentos e volte aqui para ver seu desempenho brilhar ✨
        </p>
      </div>
    );
  }

  const kpis = [
    { emoji: '🧰', label: 'Atendimentos', value: String(inPeriod.length) },
    { emoji: '✅', label: 'Concluídos', value: String(concluidos) },
    { emoji: '⏳', label: 'Aguardando peça', value: String(pendentes) },
    { emoji: '🚑', label: 'Externos', value: String(externos) },
    { emoji: '⏱️', label: 'Tempo em serviço', value: formatMinutesTotal(tempoTotal) },
    { emoji: '📈', label: 'Média por serviço', value: comDuracao > 0 ? formatMinutesTotal(tempoMedio) : '—' },
  ];

  const periodBtn = (value: ReportPeriod, label: string) =>
    `flex-1 rounded-full py-2.5 text-xs font-extrabold border-2 transition active:scale-95 ${
      period === value
        ? 'border-transparent bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-[0_6px_16px_rgba(217,70,239,0.45)]'
        : 'border-white/20 bg-white/[0.06] text-violet-100/70 hover:text-white'
    }`;

  return (
    <div className="animate-card-in space-y-4">
      {/* Seletor de período */}
      <div className="flex gap-2">
        <button onClick={() => setPeriod('semana')} className={periodBtn('semana', '7 dias')}>🗓️ 7 dias</button>
        <button onClick={() => setPeriod('mes')} className={periodBtn('mes', 'Este mês')}>📅 Este mês</button>
        <button onClick={() => setPeriod('tudo')} className={periodBtn('tudo', 'Tudo')}>🌈 Tudo</button>
      </div>
      <p className="text-center text-[11px] font-bold text-violet-100/60 -mt-2">
        Mostrando: <span className="text-amber-200">{PERIOD_LABEL[period]}</span>
      </p>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-3xl border-2 border-white/15 bg-white/[0.07] p-3.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-violet-100/70">
              {k.emoji} {k.label}
            </div>
            <div className="mt-1 text-[26px] font-black leading-none text-white">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Atendimentos por dia (últimos 7 dias) */}
      <section className="rounded-3xl border-2 border-white/15 bg-white/[0.07] p-4">
        <h3 className="mb-3 text-sm font-black text-white">📊 Atendimentos por dia</h3>
        <div className="flex h-40 items-end gap-2">
          {days.map((d) => {
            const isToday = d.date === today;
            return (
              <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-1.5 self-stretch">
                <span className={`text-xs font-black ${d.count > 0 ? 'text-white' : 'text-violet-100/40'}`}>{d.count}</span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-xl transition-all ${
                      d.count === 0
                        ? 'bg-white/10'
                        : isToday
                          ? 'bg-gradient-to-t from-orange-500 via-pink-500 to-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.5)]'
                          : 'bg-gradient-to-t from-violet-600 to-fuchsia-400'
                    }`}
                    style={{ height: d.count === 0 ? '5%' : `${Math.max((d.count / maxDay) * 100, 10)}%` }}
                  />
                </div>
                <span className={`text-[10px] font-extrabold ${isToday ? 'text-amber-300' : 'text-violet-100/60'}`}>
                  {weekdayShort(d.date)} {d.date.slice(8, 10)}
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] font-semibold text-violet-100/50">Últimos 7 dias · hoje destacado em laranja 🟠</p>
      </section>

      {/* Donuts: status e tipo */}
      <div className="grid grid-cols-2 gap-3">
        <section className="rounded-3xl border-2 border-white/15 bg-white/[0.07] p-3.5">
          <h3 className="mb-3 text-center text-xs font-black text-white">✅ Status</h3>
          <Donut
            centerTop={String(inPeriod.length)}
            centerBottom="serviços"
            segments={[
              { label: 'Concluído', value: concluidos, color: '#34d399' },
              { label: 'Aguardando Peça', value: pendentes, color: '#fbbf24' },
            ]}
          />
        </section>
        <section className="rounded-3xl border-2 border-white/15 bg-white/[0.07] p-3.5">
          <h3 className="mb-3 text-center text-xs font-black text-white">🚑 Tipo</h3>
          <Donut
            centerTop={String(inPeriod.length)}
            centerBottom="serviços"
            segments={[
              { label: 'Interno', value: inPeriod.length - externos, color: '#a78bfa' },
              { label: 'Externo', value: externos, color: '#22d3ee' },
            ]}
          />
        </section>
      </div>

      {/* Rankings */}
      <Ranking title="📍 Top setores" items={countBy(inPeriod, 'sector')} />
      <Ranking title="🔧 Top equipamentos" items={countBy(inPeriod, 'equipment')} />

      {/* Ações de relatório */}
      <div className="flex flex-wrap gap-2 pb-2">
        <button
          onClick={copyReport}
          className="flex-1 min-w-[160px] rounded-2xl bg-gradient-to-r from-pink-500 to-violet-600 py-3.5 text-sm font-black text-white shadow-[0_8px_20px_rgba(217,70,239,0.45)] hover:brightness-110 active:scale-[0.98] transition"
        >
          📄 Copiar relatório ({PERIOD_LABEL[period].toLowerCase()})
        </button>
        <button
          onClick={exportCsv}
          className="flex-1 min-w-[160px] rounded-2xl border-2 border-emerald-300/50 bg-emerald-400/15 py-3.5 text-sm font-black text-emerald-100 hover:bg-emerald-400/25 active:scale-[0.98] transition"
        >
          ⬇️ Exportar CSV (Excel)
        </button>
      </div>
      <p className="pb-4 text-center text-[11px] font-semibold text-violet-100/50">
        ⏱️ Tempos calculados dos serviços com horário de término preenchido ({comDuracao} de {inPeriod.length} no período).
      </p>
    </div>
  );
}
