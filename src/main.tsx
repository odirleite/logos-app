import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Service Worker com atualização garantida:
// - `autoUpdate`: ao detectar uma nova versão, o SW assume e a página recarrega sozinha
//   (o script mínimo injetado pelo plugin NÃO fazia isso — celular ficava preso no cache antigo);
// - checagem periódica (1h) e ao voltar para o app, para o celular nunca ficar desatualizado.
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    const checkForUpdate = () => {
      registration.update().catch(() => {
        /* offline ou sem rede: tenta de novo na próxima checagem */
      });
    };
    setInterval(checkForUpdate, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    });
    setTimeout(checkForUpdate, 5000);
  },
  onRegisterError(error) {
    console.error('[LogOS] Falha ao registrar o Service Worker:', error);
  },
});
