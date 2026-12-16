export type EntryStatus = 'concluido' | 'aguardando_peca' | 'aguardando_disponibilidade' | 'servico_externo';

/** Interno = dentro da própria unidade · Externo = serviço fora (outro hospital/empresa/cliente). */
export type ServiceType = 'interno' | 'externo';

export type EntryFilter = 'todos' | 'pendentes' | 'disponibilidade' | 'externos';

/** Uma foto anexada a uma anotação, com sua breve descrição. */
export interface NotePhoto {
  id: string;
  /** dataURL JPEG comprimido */
  photo: string;
  /** Breve descrição da foto (CAIXA ALTA) */
  caption: string;
}

/** Anotação livre com fotos (ex.: vistoria, antes/depois, evidências). */
export interface Note {
  id: string;
  /** Título opcional (CAIXA ALTA); vazio = usa a data como título */
  title: string;
  /** YYYY-MM-DD de criação */
  date: string;
  photos: NotePhoto[];
  createdAt: number;
}

/** Cor personalizada do card ('' = automático, segue a cor do status). */
export type CardColorKey = 'azul' | 'verde' | 'vermelho' | 'amarelo' | 'laranja' | 'roxo' | 'rosa' | 'grafite';

export const CARD_COLORS: Record<CardColorKey, { label: string; hex: string; darkCheck?: boolean }> = {
  azul: { label: 'Azul', hex: '#1E40AF' },
  verde: { label: 'Verde', hex: '#16A34A' },
  vermelho: { label: 'Vermelho', hex: '#DC2626' },
  amarelo: { label: 'Amarelo', hex: '#EAB308', darkCheck: true },
  laranja: { label: 'Laranja', hex: '#EA580C' },
  roxo: { label: 'Roxo', hex: '#7C3AED' },
  rosa: { label: 'Rosa', hex: '#DB2777' },
  grafite: { label: 'Grafite', hex: '#0F172A' },
};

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
  /** Cor do card escolhida pelo técnico ('' = automática pelo status) */
  cardColor: CardColorKey | '';
  /** Foto da etiqueta (série/patrimônio) comprimida em dataURL JPEG ('': sem foto) */
  photo: string;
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
