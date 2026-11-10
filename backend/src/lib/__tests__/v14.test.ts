import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { limitacoesDoTipo } from "../limitacoes.js";

/** Layout v14: correções da revisão dos sete modelos. */

const laudo = (
  tipo: TipoLaudo,
  respostasTemplate: Record<string, unknown> = {},
  obs: Record<string, unknown>[] = [{ titulo: "Sala", texto: "texto", ambiente: "Sala" }],
  conteudoGerado: Record<string, unknown> = { artRrt: "ART 0700000000000" },
) =>
  ({
    numeroLaudo: "XX-2026-001",
    tipo,
    cliente: "Cliente",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado,
    observacoes: obs.map((o, i) => ({ id: String(i), ...o })),
    usuario: { nome: "Eng.", crea: "CREA-DF 000000/D", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const v = (l: LaudoCompleto, versao: number) => {
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = versao;
  return { ...l, conteudoGerado: { ...(l.conteudoGerado as object), emissao: e } } as unknown as LaudoCompleto;
};

test("CREA e ART com sigla não repetem o rótulo", () => {
  const html = montarHTML(laudo("LAUDO_CONSTATACAO"), "PERITO", null);
  assert.ok(html.includes("CREA-DF 000000/D &nbsp;·&nbsp; ART 0700000000000"));
  assert.ok(!html.includes("CREA/CAU nº CREA-DF"));
  const semSigla = montarHTML(
    { ...laudo("LAUDO_CONSTATACAO", {}, undefined, { artRrt: "0700" }), usuario: { nome: "Eng.", crea: "12345/D" } } as unknown as LaudoCompleto,
    "PERITO",
    null,
  );
  assert.ok(semSigla.includes("CREA/CAU nº 12345/D &nbsp;·&nbsp; ART/RRT nº 0700"));
});

test("locação: o local que repete o nome do ambiente sai do quadro e da ficha", () => {
  const html = montarHTML(laudo("VISTORIA_LOCACAO"), "PERITO", null);
  assert.ok(!/<th>Local<\/th>/.test(html));
  assert.ok(!html.includes('<span class="ficha-contexto">Sala</span>'));
});

test("relatório fotográfico: cabeçalho de relatório e ressalvas próprias", () => {
  const html = montarHTML(laudo("RELATORIO_FOTOGRAFICO", {}, [{ titulo: "Fachada", texto: "t", ambiente: "Fachada" }]), "PERITO", null);
  assert.ok(html.includes("RELATÓRIO Nº XX-2026-001"));
  assert.ok(!/<th>Local<\/th>/.test(html));
  const r = limitacoesDoTipo("RELATORIO_FOTOGRAFICO", {}, 14);
  assert.ok(!r.some((t) => /documentação técnica|NBR 5674|neste laudo/i.test(t)));
});

test("locação sem as ressalvas de desempenho e NBR 5674", () => {
  const r = limitacoesDoTipo("VISTORIA_LOCACAO", {}, 14);
  assert.ok(!r.some((t) => /NBR 5674|Manifestações patológicas/.test(t)));
  assert.ok(limitacoesDoTipo("VISTORIA_LOCACAO", {}, 13).some((t) => /NBR 5674/.test(t)), "v13 mantém");
});

test("inspeção predial: falha numerada como Falha", () => {
  const html = montarHTML(
    laudo("INSPECAO_PREDIAL", {}, [
      { titulo: "Viga", texto: "t", criticidade: "critico", origem: "anomalia_endogena" },
      { titulo: "Extintor", texto: "t", criticidade: "minimo", origem: "falha_manutencao" },
    ]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Anomalia 01 — Viga"));
  assert.ok(html.includes("Falha 02 — Extintor"));
});

test("patologias: critério declarado como baseado no IBAPE (2012) e plano pelo grau de risco", () => {
  const html = montarHTML(laudo("LAUDO_PATOLOGIAS", {}, [{ titulo: "X", texto: "t", criticidade: "medio" }]), "PERITO", null);
  assert.ok(html.includes("critério baseado no item 12"));
  assert.ok(html.includes("decorre do grau de risco atribuído"));
});

test("constatação: a metodologia cita os métodos marcados", () => {
  const html = montarHTML(
    laudo("LAUDO_CONSTATACAO", { metodologiaUtilizada: ["Inspeção visual", "Medição com trena"] }),
    "PERITO",
    null,
  );
  assert.ok(html.includes("mediante inspeção visual e medição com trena"));
});

test("cautelar: anexos com o termo de autorização e a ART", () => {
  const html = montarHTML(laudo("VISTORIA_CAUTELAR", { autorizacaoAcesso: "Termo de autorização assinado" }), "PERITO", null);
  assert.ok(/<h2>\d+\. Anexos<\/h2>/.test(html));
  assert.ok(html.includes("Termo de autorização de acesso ao imóvel"));
  const verbal = montarHTML(laudo("VISTORIA_CAUTELAR", { autorizacaoAcesso: "Autorização verbal do responsável" }, undefined, {}), "PERITO", null);
  assert.ok(!/Anexos<\/h2>/.test(verbal), "sem termo nem ART, sem seção");
});

test("emissões v13 mantêm o que saiu", () => {
  const html = montarHTML(v(laudo("VISTORIA_LOCACAO"), 13), "PERITO", null);
  assert.ok(html.includes("CREA/CAU nº CREA-DF 000000/D"));
  assert.ok(/<th>Local<\/th>/.test(html));
  const rel = montarHTML(v(laudo("RELATORIO_FOTOGRAFICO"), 13), "PERITO", null);
  assert.ok(rel.includes("LAUDO Nº"));
  const vc = montarHTML(v(laudo("VISTORIA_CAUTELAR", { autorizacaoAcesso: "Termo de autorização assinado" }), 13), "PERITO", null);
  assert.ok(!/Anexos<\/h2>/.test(vc));
});
