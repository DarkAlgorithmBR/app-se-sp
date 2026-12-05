# Mapa Visual da Aprovação · SEE-SP

Aplicativo **mobile-first** (otimizado para celular e pronto para PWA) com **50 mapas ilustrados em PDF** distribuídos em **7 módulos** para o concurso da **SEE-SP**, com busca instantânea (**research**) que abre o PDF exatamente na página do tópico pesquisado.

## Como funciona

- O catálogo e o índice completo de busca ficam em `public/pdfs/indice-de-busca.json` junto com as pastas dos 7 módulos (`modulo-01-...` até `modulo-07-...`).
- A busca normaliza a consulta do usuário (minúsculas e sem acentos) e compara com `busca_normalizada`, exibindo `titulo`, `nome_modulo` e o trecho correspondente.
- Ao clicar em um resultado, o leitor de PDF (`pdfjs-dist`) abre o arquivo do módulo diretamente na página `pagina`.

## Rodar localmente

```bash
npm install
npm run dev
```

## Publicar no GitHub + Vercel

1. Envie o repositório para o GitHub.
2. Na [Vercel](https://vercel.com), importe o projeto (a Vercel detecta Vite automaticamente: `npm run build` / `dist`).
3. O arquivo `vercel.json` já aplica cache otimizado para `/pdfs/*` e rewrites de SPA.
