import { useCallback, useEffect, useMemo, useState } from 'react';

/** Evento não padronizado do Chrome/Android que permite disparar o prompt nativo de instalação. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallKind = 'prompt' | 'ios' | 'manual' | 'installed';

const DISMISS_KEY = 'logos_install_dismissed_v1';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mm = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !!mm || iosStandalone;
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/**
 * Controla a instalação do PWA como "aplicativo":
 * - Android/Chrome: captura `beforeinstallprompt` e dispara o prompt nativo;
 * - iOS/Safari: sem evento — a UI mostra o passo a passo manual;
 * - Já instalado (standalone): some para sempre; dispensar grava em localStorage.
 */
export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => detectStandalone());
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const isIOS = useMemo(() => detectIOS(), []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault(); // suprime o mini-infobar; quem mostra é o nosso banner
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const kind: InstallKind = installed ? 'installed' : deferred ? 'prompt' : isIOS ? 'ios' : 'manual';
  const visible = !installed && !dismissed;

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* armazenamento indisponível: apenas oculta nesta sessão */
    }
  }, []);

  /** Retorna 'prompted' quando o prompt nativo foi exibido; senão, quem chama mostra as instruções. */
  const promptInstall = useCallback(async (): Promise<'prompted' | 'manual'> => {
    if (!deferred) return 'manual';
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
    } catch {
      /* prompt já consumido/expirado: cai para as instruções manuais */
      setDeferred(null);
      return 'manual';
    }
    setDeferred(null);
    return 'prompted';
  }, [deferred]);

  return { kind, visible, isIOS, dismiss, promptInstall };
}
