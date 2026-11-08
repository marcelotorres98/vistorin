# Marketing — Vistorin

Peças de divulgação. **Nada desta pasta é publicado no site** (fica fora de
`frontend/public`).

A marca em vetor (SVG), o favicon e o avatar de perfil continuam em
`frontend/public/marca/`, porque o site usa esses arquivos.

## identidade-visual/

| Pasta | Arquivo | Tamanho | Uso |
|---|---|---|---|
| youtube | `vistorin-youtube-banner-canal.png` | 2560×1440 | Banner do canal (@Vistorin) |
| youtube | `vistorin-youtube-miniatura-video-inspecao-predial.png` | 1280×720 | Miniatura do vídeo de demonstração |
| reels | `vistorin-reels-tela-abertura.png` | 1080×1920 | Abertura de Reels/Shorts (no máx. 1 s) |
| reels | `vistorin-reels-tela-encerramento-teste-gratis.png` | 1080×1920 | Tela final com "Teste grátis" e @vistorinbr |
| reels | `vistorin-logo-transparente-clara.png` | fundo transparente | Logo sobre vídeo escuro |
| reels | `vistorin-logo-transparente-escura.png` | fundo transparente | Logo sobre vídeo claro |

## instagram/ (@vistorinbr)

| Pasta | Conteúdo | Tamanho |
|---|---|---|
| feed | 3 posts iniciais (postar na ordem 03, 02, 01) | 1080×1350 |
| anuncios | Imagem única do anúncio (feed, stories e reels) | 1080×1350 |
| stories | Stories dos destaques "Planos" (2) e "Dúvidas" (5) | 1080×1920 |
| destaques-capas | Capas dos 5 destaques: Sobre, Como funciona, Tipos de laudo, Planos, Dúvidas | 1080×1920 |

## _fontes/

HTML de cada peça, para editar texto e gerar de novo com `render.cjs`
(instruções no topo do arquivo). As telas do produto usadas nas peças vêm de
`frontend/public/como-funciona/`.

Antes de reaproveitar uma peça, confira preços e recursos com
`frontend/lib/planos.ts`: as artes repetem o que está lá.
