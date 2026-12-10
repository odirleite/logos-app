import { useState, useCallback, useMemo, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import type { Entry, EntryStatus, ServiceType, CardColorKey } from '../types';
import { CARD_COLORS } from '../types';
import { nowISO, nowTime, formatDuration } from '../utils/date';
import { compressPhoto } from '../utils/photo';

export interface EntryFormValues {
  osNumber: string;
  status: EntryStatus;
  serviceType: ServiceType;
  externalPlace: string;
  date: string;
  time: string;
  endTime: string;
  sector: string;
  equipment: string;
  serialNumber: string;
  description: string;
  cardColor: CardColorKey | '';
  photo: string;
}

interface EntryFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (values: EntryFormValues) => void;
  entry: Entry | null;
  entries: Entry[];
}

function topOptions(entries: Entry[], field: 'sector' | 'equipment'): string[] {
  const freq = new Map<string, number>();
  for (const e of entries) {
    const v = e[field].trim();
    if (!v) continue;
    freq.set(v, (freq.get(v) || 0) + 1);
  }
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

const inputCls =
  'w-full py-2.5 px-3 rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] text-sm uppercase placeholder:text-[#475569]/60 focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25';
const labelCls = 'text-[11px] font-extrabold text-[#475569] uppercase tracking-wider';

export default function EntryForm({ open, onClose, onSave, entry, entries }: EntryFormProps) {
  const [status, setStatus] = useState<EntryStatus>('concluido');
  const [serviceType, setServiceType] = useState<ServiceType>('interno');
  const [externalPlace, setExternalPlace] = useState('');
  const [osNumber, setOsNumber] = useState('');
  const [sector, setSector] = useState('');
  const [equipment, setEquipment] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [date, setDate] = useState(nowISO());
  const [time, setTime] = useState(nowTime());
  const [endTime, setEndTime] = useState(nowTime());
  const [description, setDescription] = useState('');
  const [cardColor, setCardColor] = useState<CardColorKey | ''>('');
  const [photo, setPhoto] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Sincroniza ao (re)abrir: edição usa os dados do registro; "Novo" usa
  // data/hora locais do momento da abertura (início e término já preenchidos).
  useEffect(() => {
    if (!open) return;
    setStatus(entry?.status ?? 'concluido');
    // Status "Serviço Externo" implica tipo Externo (equipamento fora para conserto).
    setServiceType(entry?.status === 'servico_externo' ? 'externo' : (entry?.serviceType ?? 'interno'));
    setExternalPlace(entry?.externalPlace ?? '');
    setOsNumber(entry?.osNumber ?? '');
    setSector(entry?.sector ?? '');
    setEquipment(entry?.equipment ?? '');
    setSerialNumber(entry?.serialNumber ?? '');
    setDate(entry?.date ?? nowISO());
    setTime(entry?.time ?? nowTime());
    setEndTime(entry?.endTime || nowTime());
    setDescription(entry?.description ?? '');
    setCardColor(entry?.cardColor ?? '');
    setPhoto(entry?.photo ?? '');
    setPhotoError('');
  }, [open, entry?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isEdit = entry !== null;
  const isExternalServiceStatus = status === 'servico_externo';
  const isExternal = serviceType === 'externo' || isExternalServiceStatus;

  const sectorOptions = useMemo(() => topOptions(entries, 'sector'), [entries]);
  const equipmentOptions = useMemo(() => topOptions(entries, 'equipment'), [entries]);
  const filteredSectors = useMemo(
    () => sectorOptions.filter((o) => o.toLowerCase().includes(sector.trim().toLowerCase()) && o !== sector.trim()).slice(0, 8),
    [sectorOptions, sector]
  );
  const filteredEquipments = useMemo(
    () => equipmentOptions.filter((o) => o.toLowerCase().includes(equipment.trim().toLowerCase()) && o !== equipment.trim()).slice(0, 8),
    [equipmentOptions, equipment]
  );

  const duration = formatDuration(time, endTime);
  const missingExternalPlace = isExternal && externalPlace.trim() === '';
  const invalid = sector.trim() === '' || equipment.trim() === '' || missingExternalPlace || photoBusy;

  const handlePhoto = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      setPhoto(await compressPhoto(file));
    } catch {
      setPhotoError('😕 Não consegui usar essa imagem — tente outra foto.');
    } finally {
      setPhotoBusy(false);
    }
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (invalid) return;
      onSave({
        // Todos os textos salvos em CAIXA ALTA, conforme padrão do LogOS
        osNumber: osNumber.trim().toUpperCase(),
        status,
        serviceType: isExternal ? 'externo' : serviceType,
        externalPlace: isExternal ? externalPlace.trim().toUpperCase() : '',
        date,
        time,
        endTime,
        sector: sector.trim().toUpperCase(),
        equipment: equipment.trim().toUpperCase(),
        serialNumber: serialNumber.trim().toUpperCase(),
        description: description.trim().toUpperCase(),
        cardColor,
        photo,
      });
    },
    [osNumber, status, serviceType, isExternal, externalPlace, date, time, endTime, sector, equipment, serialNumber, description, cardColor, photo, invalid, onSave]
  );

  if (!open) return null;

  const segBtn = (active: boolean, activeCls: string) =>
    `flex-1 py-3.5 rounded-2xl text-sm font-extrabold border-2 transition active:scale-[0.98] ${
      active ? activeCls : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
    }`;

  const pills = (options: string[], onPick: (v: string) => void) =>
    options.length > 0 ? (
      <div className="flex flex-wrap gap-1.5 pt-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onPick(opt)}
            className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-[#475569]/30 bg-[#E2E8F0] text-[#0F172A] hover:bg-[#1E40AF] hover:text-white transition"
          >
            {opt}
          </button>
        ))}
      </div>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-[#0F172A]/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-[#E2E8F0] bg-white p-5 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.45)]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black text-[#0F172A]">
            {isEdit ? '✏️ Editar Atendimento' : '🎉 Novo Registro'}
          </h2>
          <button type="button" onClick={onClose} className="rounded-full bg-[#E2E8F0] p-1.5 text-[#0F172A] hover:bg-[#1E40AF] hover:text-white" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Status */}
          <div className="space-y-1.5">
            <label className={labelCls}>✅ Status</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus('concluido')}
                className={segBtn(status === 'concluido', 'border-transparent bg-[#1E40AF] text-white shadow-[0_6px_16px_rgba(30,64,175,0.35)]')}
              >
                ✅ Concluído
              </button>
              <button
                type="button"
                onClick={() => setStatus('aguardando_peca')}
                className={segBtn(status === 'aguardando_peca', 'border-transparent bg-[#0F172A] text-white shadow-[0_6px_16px_rgba(15,23,42,0.35)]')}
              >
                ⏳ Aguardando Peça
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStatus('aguardando_disponibilidade')}
              className={`${segBtn(status === 'aguardando_disponibilidade', 'border-transparent bg-[#475569] text-white shadow-[0_6px_16px_rgba(71,85,105,0.4)]')} w-full`}
            >
              🛏️ Ag. Disponibilidade Setor
            </button>
            {status === 'aguardando_disponibilidade' && (
              <p className="text-[11px] font-semibold text-[#475569] animate-card-in">
                🛏️ Para equipamentos em leito de isolamento ou setor indisponível — ficam na seção de monitoramento, sem sumir da sua lista.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setStatus('servico_externo');
                setServiceType('externo');
              }}
              className={`${segBtn(status === 'servico_externo', 'border-transparent bg-[#1E40AF] text-white shadow-[0_6px_16px_rgba(30,64,175,0.35)]')} w-full`}
            >
              🚑 Serviço Externo
            </button>
            {status === 'servico_externo' && (
              <p className="text-[11px] font-semibold text-[#475569] animate-card-in">
                🚑 Equipamento fora para serviço externo — informe a empresa/local abaixo. A OS fica como
                <b> Serviço Externo</b> (não concluída) até o equipamento voltar.
              </p>
            )}
          </div>

          {/* 2. Tipo de serviço: Interno x Externo */}
          <div className="space-y-1.5">
            <label className={labelCls}>🚑 Tipo de serviço</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isExternalServiceStatus}
                title={isExternalServiceStatus ? 'Status Serviço Externo exige tipo Externo' : undefined}
                onClick={() => setServiceType('interno')}
                className={`${segBtn(!isExternal, 'border-transparent bg-[#475569] text-white shadow-[0_6px_16px_rgba(71,85,105,0.4)]')} ${isExternalServiceStatus ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                🏥 Interno
              </button>
              <button
                type="button"
                onClick={() => setServiceType('externo')}
                className={segBtn(isExternal, 'border-transparent bg-[#1E40AF] text-white shadow-[0_6px_16px_rgba(30,64,175,0.35)]')}
              >
                🚑 Externo
              </button>
            </div>
          </div>

          {/* Seção exclusiva do serviço externo */}
          {isExternal && (
            <div className="space-y-1.5 rounded-2xl border-2 border-[#1E40AF]/40 bg-[#1E40AF]/5 p-3 animate-card-in">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E40AF]" htmlFor="externalPlace">
                📍 Onde foi o serviço externo? <span className="text-[#1E40AF]">*</span>
              </label>
              <input
                id="externalPlace"
                className="w-full rounded-xl border-2 border-[#1E40AF]/30 bg-white px-3 py-2.5 text-sm text-[#0F172A] placeholder:text-[#475569]/60 focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25"
                placeholder="Ex: Hospital Vida Nova — contrato externo"
                value={externalPlace}
                onChange={(e) => setExternalPlace(e.target.value.toUpperCase())}
              />
              <p className="text-[10px] font-semibold text-[#475569]">Aparece no card como 🚑 Externo e no filtro de externos.</p>
            </div>
          )}

          {/* 3. Nº da OS */}
          <div className="space-y-1.5">
            <label className={labelCls} htmlFor="osNumber">🔢 Nº da OS (Effort / Arkmeds)</label>
            <input id="osNumber" className={inputCls} placeholder="Ex: 48291 (opcional)" value={osNumber} onChange={(e) => setOsNumber(e.target.value.toUpperCase())} />
          </div>

          {/* 4. Setor */}
          <div className="space-y-1.5">
            <label className={labelCls} htmlFor="sector">📍 Setor <span className="text-[#1E40AF]">*</span></label>
            <input id="sector" className={inputCls} placeholder="Ex: UTI Adulto" value={sector} onChange={(e) => setSector(e.target.value.toUpperCase())} autoComplete="off" />
            {pills(filteredSectors, (v) => setSector(v.toUpperCase()))}
          </div>

          {/* 5. Equipamento */}
          <div className="space-y-1.5">
            <label className={labelCls} htmlFor="equipment">🔧 Equipamento <span className="text-[#1E40AF]">*</span></label>
            <input id="equipment" className={inputCls} placeholder="Ex: Monitor Multiparâmetro" value={equipment} onChange={(e) => setEquipment(e.target.value.toUpperCase())} autoComplete="off" />
            {pills(filteredEquipments, (v) => setEquipment(v.toUpperCase()))}
          </div>

          {/* 6. Série / Patrimônio */}
          <div className="space-y-1.5">
            <label className={labelCls} htmlFor="serialNumber">🏷️ Série / Patrimônio</label>
            <input
              id="serialNumber"
              className={`${inputCls} uppercase`}
              placeholder="Ex: NS-2024-001"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value.toUpperCase())}
            />
          </div>

          {/* 7. Data, início e término */}
          <div className="space-y-1.5">
            <label className={labelCls} htmlFor="date">🗓️ Data</label>
            <input id="date" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className={labelCls} htmlFor="time">⏰ Início</label>
              <input id="time" type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className={labelCls} htmlFor="endTime">🏁 Término</label>
              <input id="endTime" type="time" className={inputCls} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="-mt-2">
            {duration && duration !== '0min' ? (
              <span className="inline-flex items-center rounded-full bg-[#E2E8F0] border border-[#1E40AF]/40 px-2.5 py-1 text-[11px] font-extrabold text-[#1E40AF]">
                ⏱️ Serviço de {duration}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-bold text-[#475569]">
                🏁 Ajuste o horário de término ao concluir o serviço
              </span>
            )}
          </div>

          {/* 8. Descrição */}
          <div className="space-y-1.5">
            <label className={labelCls} htmlFor="description">📝 Descrição do Serviço</label>
            <textarea
              id="description"
              rows={3}
              className={`${inputCls} resize-none leading-relaxed`}
              placeholder="O que foi feito (ou a peça pendente)? Conta aí…"
              value={description}
              onChange={(e) => setDescription(e.target.value.toUpperCase())}
            />
          </div>

          {/* 9. Foto da etiqueta (série/patrimônio) */}
          <div className="space-y-1.5">
            <span className={labelCls}>📸 Foto da etiqueta <span className="normal-case text-[#475569]/70">(série/patrimônio)</span></span>
            {photo ? (
              <div className="relative animate-card-in">
                <img
                  src={photo}
                  alt="Foto da etiqueta do equipamento"
                  className="max-h-44 w-full rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] object-contain"
                />
                <button
                  type="button"
                  onClick={() => setPhoto('')}
                  className="absolute right-2 top-2 rounded-full bg-[#0F172A] p-2 text-white shadow-[0_4px_10px_rgba(15,23,42,0.4)] active:scale-90 transition"
                  aria-label="Remover foto"
                >
                  <X size={16} />
                </button>
                <span className="absolute bottom-2 left-2 rounded-full bg-[#0F172A]/85 px-2.5 py-1 text-[10px] font-black text-white">
                  🏷️ Etiqueta anexada
                </span>
              </div>
            ) : (
              <label
                htmlFor="photoInput"
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1E40AF]/50 bg-[#1E40AF]/5 py-4 text-sm font-black text-[#1E40AF] transition active:scale-[0.99] ${photoBusy ? 'opacity-50 pointer-events-none' : 'cursor-pointer hover:bg-[#1E40AF]/10'}`}
              >
                {photoBusy ? '⏳ Otimizando foto…' : '📷 Tirar foto ou escolher da galeria'}
                <input
                  id="photoInput"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  disabled={photoBusy}
                  onChange={handlePhoto}
                />
              </label>
            )}
            {photoError && <p className="text-[11px] font-bold text-[#475569]">{photoError}</p>}
            <p className="text-[10px] font-semibold text-[#475569]">
              Foto da etiqueta com o número de série/patrimônio, salva comprimida no aparelho junto da OS 📸
            </p>
          </div>

          {/* 10. Cor do card */}
          <div className="space-y-1.5">
            <label className={labelCls}>🎨 Cor do card</label>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => setCardColor('')}
                aria-label="Cor automática (pelo status)"
                title="Automático (pelo status)"
                className={`flex h-10 items-center rounded-full border-2 px-3 text-[11px] font-black transition active:scale-95 ${
                  cardColor === ''
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#475569]'
                }`}
              >
                Automático
              </button>
              {(Object.entries(CARD_COLORS) as [CardColorKey, (typeof CARD_COLORS)[CardColorKey]][]).map(([key, c]) => {
                const active = cardColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCardColor(active ? '' : key)}
                    aria-label={`Cor ${c.label}`}
                    title={c.label}
                    style={{ backgroundColor: c.hex }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full shadow-[0_4px_10px_rgba(15,23,42,0.25)] transition active:scale-90 ${
                      active ? 'ring-[3px] ring-[#0F172A] ring-offset-2 scale-110' : 'hover:scale-110'
                    }`}
                  >
                    {active && <Check size={20} strokeWidth={3.5} style={{ color: c.darkCheck ? '#0F172A' : '#FFFFFF' }} />}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] font-semibold text-[#475569]">
              {cardColor === ''
                ? 'Automático: a cor segue o status (azul, grafite, ardósia…) 🎨'
                : `Card pintado de ${CARD_COLORS[cardColor].label.toLowerCase()} — toque de novo para voltar ao automático.`}
            </p>
          </div>

          {invalid && (
            <p className="text-[11px] font-bold text-[#475569]">
              ⚠️ Para salvar, preencha {missingExternalPlace ? 'o local do serviço externo' : 'setor e equipamento'}
              {missingExternalPlace && sector.trim() === '' ? ', além de setor e equipamento' : ''}.
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] py-3 text-sm font-extrabold text-[#475569] hover:text-[#0F172A] transition active:scale-[0.98]"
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
              {isEdit ? '💾 Salvar Alterações' : '🚀 Registrar Atendimento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
