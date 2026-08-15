/**
 * Harness de avaliação do enriquecimento.
 *
 * Roda o mesmo conjunto de observações em N modelos, grava as saídas lado a
 * lado e mede custo real por observação. Serve para decidir modelo por
 * evidência — não por fé.
 *
 * Uso:
 *   npx tsx scripts/eval-enriquecimento/index.ts
 *   npx tsx scripts/eval-enriquecimento/index.ts openai/gpt-5.6-luna,openai/gpt-5.6-terra
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chamarIA } from "../../src/services/openrouter.js";
import {
  PREFIXO_SISTEMA,
  montarMensagemUsuario,
  respostaEnriquecimentoSchema,
} from "../../src/services/enriquecimento.js";
import { MODELO_ENRICH_DEFAULT, MODELO_ENRICH_PREMIUM } from "../../src/lib/modelosIA.js";
import { CASOS } from "./casos.js";

/** Padrões de hedge proibidos pelo prompt (2.2). */
const HEDGE: { nome: string; re: RegExp }[] = [
  { nome: "conforme o caso", re: /conforme o caso/i },
  { nome: "se disponível", re: /se dispon[íi]vel/i },
  { nome: "se aplicável", re: /se aplic[áa]vel/i },
  { nome: "eventualmente", re: /eventualmente/i },
  { nome: "possivelmente", re: /possivelmente/i },
  { nome: "é fundamental determinar", re: /[ée] fundamental determinar/i },
  { nome: "deve-se verificar se/qual", re: /deve-se verificar (se|qual)/i },
  { nome: "alternativa A ou B", re: /\b\w+\s+ou\s+(de\s+)?\w+,\s*(conforme|caso|dependendo)/i },
];

const NORMA_VALIDA = /^NBR\s?\d{3,5}(\s|$|:)/;

interface Linha {
  caso: string;
  modelo: string;
  ok: boolean;
  erro?: string;
  hedge: string[];
  temCriticidade: boolean;
  criticidade?: string;
  normasInvalidas: string[];
  qtdPerguntas: number;
  tokensEntrada: number;
  tokensSaida: number;
  tokensCache: number;
  custoUSD: number | null;
  duracaoMs: number;
  saida?: unknown;
}

async function rodar(modelos: string[]) {
  const linhas: Linha[] = [];

  for (const modelo of modelos) {
    for (const caso of CASOS) {
      const base: Linha = {
        caso: caso.id,
        modelo,
        ok: false,
        hedge: [],
        temCriticidade: false,
        normasInvalidas: [],
        qtdPerguntas: 0,
        tokensEntrada: 0,
        tokensSaida: 0,
        tokensCache: 0,
        custoUSD: null,
        duracaoMs: 0,
      };

      try {
        const r = await chamarIA({
          sistema: PREFIXO_SISTEMA,
          usuario: montarMensagemUsuario(caso),
          modelo,
          temperatura: 0.3,
          maxTokens: 1500,
          schemaJson: {
            name: "enriquecimento_anomalia",
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                constatacao: { type: "string" },
                diagnostico: { type: "string" },
                causa_provavel: { type: "string" },
                recomendacao: { type: "string" },
                criticidade_sugerida: {
                  type: "string",
                  enum: ["baixa", "media", "alta", "critica"],
                },
                normas_aplicaveis: { type: "array", items: { type: "string" } },
                informacoes_faltantes: { type: "array", items: { type: "string" } },
              },
              required: [
                "constatacao",
                "diagnostico",
                "causa_provavel",
                "recomendacao",
                "criticidade_sugerida",
                "normas_aplicaveis",
                "informacoes_faltantes",
              ],
            },
          },
        });

        Object.assign(base, {
          tokensEntrada: r.tokensEntrada,
          tokensSaida: r.tokensSaida,
          tokensCache: r.tokensCache,
          custoUSD: r.custoUSD,
          duracaoMs: r.duracaoMs,
        });

        const parsed = respostaEnriquecimentoSchema.safeParse(
          JSON.parse(r.conteudo.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "")),
        );
        if (!parsed.success) {
          base.erro = "schema inválido: " + parsed.error.issues[0]?.message;
        } else {
          const d = parsed.data;
          const texto = [d.constatacao, d.diagnostico, d.causa_provavel, d.recomendacao].join(" ");
          base.ok = true;
          base.hedge = HEDGE.filter((h) => h.re.test(texto)).map((h) => h.nome);
          base.temCriticidade = Boolean(d.criticidade_sugerida);
          base.criticidade = d.criticidade_sugerida;
          base.normasInvalidas = d.normas_aplicaveis.filter((n) => !NORMA_VALIDA.test(n));
          base.qtdPerguntas = d.informacoes_faltantes.length;
          base.saida = d;
        }
      } catch (err) {
        base.erro = err instanceof Error ? err.message : String(err);
      }

      linhas.push(base);
      const status = base.ok ? (base.hedge.length ? "HEDGE" : "ok") : "FALHOU";
      console.log(
        `  ${modelo.padEnd(24)} ${base.caso.padEnd(14)} ${status.padEnd(7)} ${base.duracaoMs}ms US$${base.custoUSD?.toFixed(6) ?? "?"}`,
      );
    }
  }
  return linhas;
}

function relatorio(linhas: Linha[], modelos: string[]): string {
  const l: string[] = ["# Avaliação de enriquecimento", "", `Gerado em ${new Date().toISOString()}`, ""];

  l.push("## Resumo por modelo", "");
  l.push("| Modelo | Casos | Schema OK | Com hedge | Normas inválidas | Custo total | Custo/obs | Tempo médio |");
  l.push("|---|---|---|---|---|---|---|---|");
  for (const m of modelos) {
    const ls = linhas.filter((x) => x.modelo === m);
    const custo = ls.reduce((s, x) => s + (x.custoUSD ?? 0), 0);
    const tempo = ls.reduce((s, x) => s + x.duracaoMs, 0) / (ls.length || 1);
    l.push(
      `| ${m} | ${ls.length} | ${ls.filter((x) => x.ok).length} | ${ls.filter((x) => x.hedge.length).length} | ${ls.reduce((s, x) => s + x.normasInvalidas.length, 0)} | US$ ${custo.toFixed(6)} | US$ ${(custo / (ls.length || 1)).toFixed(6)} | ${Math.round(tempo)}ms |`,
    );
  }

  l.push("", "## Detalhe por caso", "");
  l.push("| Caso | Modelo | OK | Hedge | Criticidade | Perguntas | in/out | Custo |");
  l.push("|---|---|---|---|---|---|---|---|");
  for (const x of linhas) {
    l.push(
      `| ${x.caso} | ${x.modelo.split("/").pop()} | ${x.ok ? "✓" : "✗ " + (x.erro ?? "")} | ${x.hedge.join(", ") || "—"} | ${x.criticidade ?? "—"} | ${x.qtdPerguntas} | ${x.tokensEntrada}/${x.tokensSaida} | US$ ${x.custoUSD?.toFixed(6) ?? "?"} |`,
    );
  }

  l.push("", "## Saídas lado a lado", "");
  for (const caso of CASOS) {
    l.push(`### ${caso.id}`, "", `**Entrada:** ${caso.texto}`, "");
    if (caso.nota) l.push(`> ${caso.nota}`, "");
    for (const m of modelos) {
      const x = linhas.find((y) => y.caso === caso.id && y.modelo === m);
      l.push(`**${m}**`, "");
      l.push("```json", JSON.stringify(x?.saida ?? { erro: x?.erro }, null, 2), "```", "");
    }
  }
  return l.join("\n");
}

const modelos = (process.argv[2] ?? `${MODELO_ENRICH_DEFAULT},${MODELO_ENRICH_PREMIUM}`).split(",");
console.log(`Avaliando ${CASOS.length} casos em ${modelos.length} modelo(s):\n`);

const linhas = await rodar(modelos);
const dir = join(process.cwd(), "scripts", "eval-enriquecimento", "resultados");
mkdirSync(dir, { recursive: true });
const arquivo = join(dir, `eval-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.md`);
writeFileSync(arquivo, relatorio(linhas, modelos));

console.log(`\nRelatório: ${arquivo}`);
for (const m of modelos) {
  const ls = linhas.filter((x) => x.modelo === m);
  const custo = ls.reduce((s, x) => s + (x.custoUSD ?? 0), 0);
  console.log(
    `  ${m}: ${ls.filter((x) => x.ok).length}/${ls.length} válidos, ${ls.filter((x) => x.hedge.length).length} com hedge, US$ ${custo.toFixed(6)} total`,
  );
}
