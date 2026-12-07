# CLAUDE.md

## Projeto

Site de portfólio pessoal. Tudo em HTML, CSS e JavaScript puros.

## Stack e restrições

- HTML, CSS e JS puros. Sem frameworks (React, Vue, Svelte, Angular etc.) e sem build (sem Vite, Webpack, npm scripts de compilação, TypeScript, Sass, Tailwind etc.). O site deve abrir direto no navegador.
- **Não adicionar nenhuma biblioteca externa (CSS ou JS, incluindo CDN) sem perguntar antes.** Se uma biblioteca parecer útil, pergunte ao usuário e aguarde a resposta.
- Fonte: **Inter**. Pode ser carregada do Google Fonts; é a única exceção de recurso externo já autorizada.

## Estrutura de arquivos

```
index.html        # página principal
css/styles.css    # todos os estilos
js/main.js        # todo o comportamento
```

Não criar outros arquivos de código sem necessidade clara. Imagens e assets vão em pastas próprias (ex.: `img/`), não misturados com o código.

## Design

- Texto: `#FAFAF8`
- Fundo: `#1A1A1A`
- Botões e destaques: `#ffa500`
- Hover do menu: `#F54927` (variável `--color-hover`)
- Fonte: Inter, com fallback `system-ui, sans-serif`.
- Definir as cores como variáveis CSS em `:root` (ex.: `--color-bg`, `--color-text`, `--color-primary`) e usar as variáveis, não os valores hexadecimais repetidos.
- Layout responsivo, mobile first, sem rolagem horizontal na página.

## Convenções

- Idioma do conteúdo e dos comentários: português (Brasil).
- HTML semântico (`header`, `main`, `section`, `footer`, etc.), com `lang="pt-BR"` e textos alternativos em imagens.
- CSS sem `!important` e sem IDs para estilização; usar classes.
- JS em modo estrito dentro de uma IIFE ou módulo (`<script type="module">` é aceitável, pois não exige build). Sem variáveis globais desnecessárias.
- Manter o código simples e legível. Não adicionar abstrações ou funcionalidades que não foram pedidas.

## Ao trabalhar neste projeto

- Antes de adicionar dependências, bibliotecas ou mudar a estrutura de pastas, pergunte.
- Para verificar mudanças, abra o `index.html` no navegador ou use o skill `run` quando disponível.
