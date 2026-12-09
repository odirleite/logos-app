import type { Entry } from '../types';
import { STATUS_LABEL, SERVICE_TYPE_LABEL } from '../types';
import { formatDuration } from './date';

export function formatOsCopy(entry: Entry): string {
  const [y, m, d] = entry.date.split('-');
  const br = `${d}/${m}/${y}`;
  const dur = formatDuration(entry.time, entry.endTime);
  const clock = entry.endTime ? `${entry.time}→${entry.endTime}` : entry.time;
  // Status "Serviço Externo" já diz o tipo — não duplica; mantém só o local/empresa.
  const tipoTxt =
    entry.status === 'servico_externo'
      ? entry.externalPlace
        ? ` | Local: ${entry.externalPlace}`
        : ''
      : entry.serviceType === 'externo'
        ? ` | Tipo: Externo${entry.externalPlace ? ` — ${entry.externalPlace}` : ''}`
        : ` | Tipo: ${SERVICE_TYPE_LABEL.interno}`;
  const durTxt = dur && dur !== '0min' ? ` | Duração: ${dur}` : '';
  return `[${br} ${clock}] OS: ${entry.osNumber || 'S/N'} | Status: ${STATUS_LABEL[entry.status]}${tipoTxt} | Setor: ${entry.sector} | Equip: ${entry.equipment} | NS: ${entry.serialNumber || 'N/I'}${durTxt} | Serviço: ${entry.description}`;
}

/**
 * Copia texto com fallback (execCommand) para contextos sem Clipboard API
 * (ex.: WebView antiga / contexto não seguro). Retorna true se copiou.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error('Clipboard API indisponível');
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
