export type EntryStatus = 'concluido' | 'aguardando_peca' | 'aguardando_disponibilidade' | 'servico_externo';

/** Interno = dentro da própria unidade · Externo = serviço fora (outro hospital/empresa/cliente). */
export type ServiceType = 'interno' | 'externo';

export type EntryFilter = 'todos' | 'pendentes' | 'disponibilidade' | 'externos';

export interface Entry {
  id: string;
  osNumber: string;
  status: EntryStatus;
  /** 'interno' (padrão) ou 'externo' */
  serviceType: ServiceType;
  /** Local/empresa do serviço externo — preenchido quando serviceType === 'externo' */
  externalPlace: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm — início do serviço
  /** HH:mm — término do serviço; '' em registros antigos/sem término informado */
  endTime: string;
  sector: string;
  equipment: string;
  serialNumber: string;
  description: string;
  createdAt: number;
}

export const STATUS_LABEL: Record<EntryStatus, string> = {
  concluido: 'Concluído',
  aguardando_peca: 'Aguardando Peça',
  aguardando_disponibilidade: 'Ag. Disponibilidade Setor',
  servico_externo: 'Serviço Externo',
};

export const SERVICE_TYPE_LABEL: Record<ServiceType, string> = {
  interno: 'Interno',
  externo: 'Externo',
};

export type PersistStatus = 'blindado' | 'aviso' | 'desconhecido';
