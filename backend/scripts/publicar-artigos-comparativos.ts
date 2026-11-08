/**
 * Publica (ou atualiza) os artigos comparativos escritos à mão.
 * Uso: npx tsx --env-file=.env scripts/publicar-artigos-comparativos.ts scripts/artigos
 * Os textos foram escritos à mão (não pela fila de geração automática):
 * citam o produto e precisam bater com o que ele faz de verdade.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "../src/lib/prisma.js";

const pasta = process.argv[2];
if (!pasta) throw new Error("Informe a pasta dos arquivos .md");

const ARTIGOS = [
  {
    arquivo: "1-como-escolher.md",
    slug: "como-escolher-um-software-para-laudos-de-engenharia",
    titulo: "Como escolher um software para laudos de engenharia: 8 critérios",
    descricao:
      "Word, IA genérica, app de vistoria ou software de laudo técnico? Os 8 critérios para escolher a ferramenta certa, com checklist para comparar.",
    palavraChave: "software para laudo de engenharia",
  },
  {
    arquivo: "2-word-vs-software.md",
    slug: "word-ou-software-de-laudo-quanto-tempo-voce-perde-por-vistoria",
    titulo: "Word ou software de laudo: quanto tempo você perde por vistoria",
    descricao:
      "Onde o tempo vai em um laudo feito no Word, como calcular com os seus números e o que muda com um software de laudo técnico.",
    palavraChave: "modelo de laudo no word",
  },
  {
    arquivo: "3-chatgpt.md",
    slug: "laudo-tecnico-no-chatgpt-por-que-usar-o-vistorin",
    titulo: "Laudo técnico no ChatGPT? Por que usar o Vistorin em vez de uma IA genérica",
    descricao:
      "Onde o ChatGPT ajuda e onde atrapalha em um laudo de engenharia: suposições, grau de risco, fotos, PDF e dados do cliente.",
    palavraChave: "laudo técnico com chatgpt",
  },
];

for (const a of ARTIGOS) {
  if (a.descricao.length > 160) throw new Error(`Descrição longa demais: ${a.slug}`);
  const conteudoMarkdown = readFileSync(join(pasta, a.arquivo), "utf8").trim();
  const palavras = conteudoMarkdown.split(/\s+/).length;
  const dados = {
    titulo: a.titulo,
    descricao: a.descricao,
    conteudoMarkdown,
    palavraChave: a.palavraChave,
    categoria: "geral",
    tempoLeituraMin: Math.max(3, Math.round(palavras / 200)),
    publicado: true,
  };
  const post = await prisma.postBlog.upsert({
    where: { slug: a.slug },
    create: { slug: a.slug, ...dados },
    update: dados,
  });
  console.log(`ok  /blog/${post.slug}  (${palavras} palavras, ${dados.tempoLeituraMin} min)`);
}

await prisma.$disconnect();
