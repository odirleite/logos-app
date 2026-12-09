import { useEffect, useState } from 'react';
import type { PersistStatus } from '../types';

/**
 * Verifica e solicita a persistência de armazenamento do navegador
 * (Storage Persistence API), protegendo os dados contra limpeza automática
 * do Android quando o espaço está baixo.
 */
export function usePersistence(): PersistStatus {
  const [status, setStatus] = useState<PersistStatus>('desconhecido');

  useEffect(() => {
    async function check() {
      if (!navigator.storage || !navigator.storage.persist) {
        setStatus('desconhecido');
        return;
      }
      try {
        const already = await navigator.storage.persisted();
        if (already) {
          setStatus('blindado');
          return;
        }
        const granted = await navigator.storage.persist();
        setStatus(granted ? 'blindado' : 'aviso');
      } catch {
        setStatus('aviso');
      }
    }
    check();
  }, []);

  return status;
}
