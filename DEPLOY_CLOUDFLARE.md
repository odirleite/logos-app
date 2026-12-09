# Deploy LogOS — Cloudflare Pages

Este documento descreve o passo a passo enxuto para publicar a pasta `dist` do LogOS no Cloudflare Pages.

## Pré-requisitos

- [Node.js](https://nodejs.org/) instalado (v18+)
- Conta no [Cloudflare](https://dash.cloudflare.com/)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install/) instalado:

```bash
npm install -g wrangler
# ou localmente no projeto
npm install wrangler --save-dev
```

## 1. Build de produção

Gere a estática otimizada (inclui Service Worker `sw.js` e `manifest.webmanifest`):

```bash
npm install
npm run build
```

A saída fica em `dist/`. Verifique se `dist/sw.js` e `dist/manifest.webmanifest` foram gerados — são essenciais para o funcionamento offline e instalação como PWA.

## 2. Deploy via CLI (Wrangler)

```bash
npx wrangler pages deploy dist --project-name=logos-app
```

Opções úteis:

- `--branch=main` para definir o ramo de produção.
- `--commit-dirty` se houver mudanças não commitadas no repositório.

Exemplo completo:

```bash
npx wrangler pages deploy dist --project-name=logos-app --branch=main
```

Após o deploy, o Wrangler imprime a URL da página (ex: `https://logos-app.<subdomain>.pages.dev`).

## 3. Deploy via integração Git (GitHub / GitLab)

1. Acesse [Cloudflare Pages](https://dash.cloudflare.com/) → **Pages** → **Create a project**.
2. Conecte seu repositório Git que contém o projeto LogOS.
3. Configure as definições de build:

   | Campo | Valor |
   |-------|-------|
   | Framework preset | Vite (ou "Nenhum") |
   | Comando de build | `npm run build` |
   | Diretório de distribuição | `dist` |
   | Comando de deploy | **vazio/padrão do Pages** (não colocar o wrangler aqui) |
   | Variável de ambiente | `NODE_VERSION` = `18` (ou superior) |

   > ⚠️ **Não** use `npx wrangler pages deploy …` como comando de build dentro do Pages:
   > ele roda *dentro* do build do Cloudflare, o Wrangler tenta reconfigurar o
   > `vite.config.ts` automaticamente e falha (ex.: *"The version of Vite used in
   > the project cannot be automatically configured"* em Vite < 6 — este projeto
   > já está no Vite 6). O comando `wrangler pages deploy` da seção 2 é para
   > rodar **na sua máquina**, fora do build do Pages. Na integração Git, o
   > próprio Pages publica a pasta `dist` após o `npm run build`.

4. Salve e faça um `push` para o ramo de produção. O Pages construirá e implantará automaticamente a cada novo commit.

## 4. Verificação da PWA

Após publicar, acesse pelo Chrome Android:

1. Abra o site pelo HTTPS (obrigatório para Service Worker).
2. O ícone "Instalar aplicativo" deve aparecer na barra de endereço.
3. Confira em **DevTools → Application → Manifest** que `name` é "LogOS - Diário Técnico" e os ícones `pwa-192x192.png` / `pwa-512x512.png` carregam sem erros de 404.
4. Em **DevTools → Application → Service Workers**, confirme que o `sw.js` está ativo (vermelho/ativado) e que o precache listou os arquivos.
5. Teste offline: ative "Offline" na aba Network e recarregue — o app deve abrir instantaneamente.

## Estrutura esperada em `dist/`

```
dist/
├── index.html
├── sw.js
├── manifest.webmanifest
├── pwa-192x192.png
├── pwa-512x512.png
├── apple-touch-icon.png
└── assets/
    └── ... (JS/CSS da aplicação)
```
