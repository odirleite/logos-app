import { useState } from 'react';
import { X, Share, MoreVertical, MousePointerClick } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

/**
 * Faixa amigável de instalação do PWA "como aplicativo":
 * Android abre o prompt nativo; iPhone mostra o passo a passo do Safari.
 * Some para sempre depois de instalado ou dispensado (localStorage).
 */
export default function InstallBanner() {
  const { kind, visible, isIOS, dismiss, promptInstall } = useInstallPrompt();
  const [showHelp, setShowHelp] = useState(false);

  if (!visible) return null;

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result === 'manual') setShowHelp(true);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-md px-4 pt-3 animate-card-in">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1E40AF] to-[#0F172A] p-4 shadow-[0_12px_28px_rgba(30,64,175,0.4)]">
          <button
            onClick={dismiss}
            className="absolute right-2.5 top-2.5 rounded-full p-1 text-white/70 hover:bg-white/15 hover:text-white transition"
            aria-label="Dispensar"
          >
            <X size={16} />
          </button>
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.svg"
              alt="LogOS"
              className="h-16 w-16 shrink-0 rounded-[18px] ring-2 ring-white/60 shadow-lg"
              width={64}
              height={64}
            />
            <div className="min-w-0 pr-4">
              <p className="text-[15px] font-black leading-tight text-white">📲 Instale o LogOS no celular</p>
              <p className="mt-1 text-xs font-semibold leading-snug text-[#E2E8F0]">
                Atalho na tela inicial, abre em 1 toque e funciona 100% offline — como um aplicativo de verdade 🛡️
              </p>
            </div>
          </div>
          <button
            onClick={handleInstall}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-black text-[#0F172A] shadow-[0_6px_16px_rgba(15,23,42,0.35)] hover:bg-[#E2E8F0] active:scale-[0.98] transition"
          >
            🚀 Instalar agora
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-[#0F172A]/70 backdrop-blur-sm" onClick={() => setShowHelp(false)} />
          <div className="animate-card-in relative w-full max-w-sm rounded-3xl border-2 border-[#E2E8F0] bg-white p-5 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.45)]">
            <div className="mb-1 flex items-start justify-between gap-3">
              <h2 className="text-lg font-black text-[#0F172A]">
                {isIOS ? '🍎 Instalar no iPhone' : '🤖 Instalar no Android'}
              </h2>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="rounded-full bg-[#E2E8F0] p-1.5 text-[#0F172A] hover:bg-[#1E40AF] hover:text-white"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm font-semibold text-[#475569]">
              {isIOS
                ? 'O Safari não tem botão automático — leva 10 segundos:'
                : 'Se o botão automático não apareceu, instale pelo menu do Chrome:'}
            </p>

            <ol className="mt-4 space-y-3">
              {isIOS ? (
                <>
                  <li className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-white">
                      <Share size={18} />
                    </span>
                    <span className="text-sm font-bold text-[#0F172A]">Toque no botão <b>Compartilhar</b> na barra do Safari</span>
                  </li>
                  <li className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#475569] text-white text-base font-black">＋</span>
                    <span className="text-sm font-bold text-[#0F172A]">Role e escolha <b>“Adicionar à Tela de Início”</b></span>
                  </li>
                  <li className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-white text-base">✅</span>
                    <span className="text-sm font-bold text-[#0F172A]">Toque em <b>“Adicionar”</b> — pronto, virou app! 🎉</span>
                  </li>
                </>
              ) : (
                <>
                  <li className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-white">
                      <MoreVertical size={18} />
                    </span>
                    <span className="text-sm font-bold text-[#0F172A]">Abra o menu <b>⋮</b> do Chrome, no canto superior</span>
                  </li>
                  <li className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#475569] text-white">
                      <MousePointerClick size={18} />
                    </span>
                    <span className="text-sm font-bold text-[#0F172A]">Toque em <b>“Instalar app”</b> (ou “Adicionar à tela inicial”)</span>
                  </li>
                  <li className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] border-2 border-[#E2E8F0] p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-white text-base">✅</span>
                    <span className="text-sm font-bold text-[#0F172A]">Confirme em <b>“Instalar”</b> — o ícone do LogOS aparece na tela inicial! 🎉</span>
                  </li>
                </>
              )}
            </ol>

            <button
              onClick={() => setShowHelp(false)}
              className="mt-5 w-full rounded-2xl bg-[#1E40AF] py-3 text-sm font-black text-white shadow-[0_8px_20px_rgba(30,64,175,0.4)] hover:bg-[#0F172A] active:scale-[0.98] transition"
            >
              👍 Entendi!
            </button>
            <p className="mt-3 text-center text-[11px] font-semibold text-[#475569]">
              Depois, abra pelo ícone 📋 — abre instantâneo, mesmo sem sinal nenhum.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
