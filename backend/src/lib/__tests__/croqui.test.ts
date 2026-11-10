import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { lerCroqui, parametrosCroqui } from "../croqui.js";
import { limitacoesDoTipo } from "../limitacoes.js";

/** Layout v13: croqui marcado pelo perito e ajustes da revisão do laudo cautelar. */

const laudo = (
  tipo: TipoLaudo,
  respostasTemplate: Record<string, unknown> = {},
  obs: Record<string, unknown>[] = [{ texto: "Sinais de umidade no muro." }],
  conteudoGerado: Record<string, unknown> | null = null,
) =>
  ({
    numeroLaudo: "VC-2026-001",
    tipo,
    cliente: "Solicitante",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado,
    observacoes: obs.map((o, i) => ({ id: String(i), ...o })),
    usuario: { nome: "Eng.", crea: "CREA 1", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const croquiOk = JSON.stringify({
  centro: { lat: -15.72, lng: -47.87 },
  zoom: 19,
  v: { lat: -15.7201, lng: -47.8702 },
  o: { lat: -15.7199, lng: -47.8698 },
});

test("lerCroqui aceita o formato do editor e rejeita o inválido", () => {
  const c = lerCroqui(croquiOk);
  assert.ok(c);
  assert.equal(c!.zoom, 19);
  assert.equal(lerCroqui(""), null);
  assert.equal(lerCroqui("{lixo"), null);
  assert.equal(lerCroqui(JSON.stringify({ centro: { lat: 0, lng: 0 }, zoom: 19, v: null, o: null })), null, "sem marcador");
  assert.equal(lerCroqui(JSON.stringify({ centro: { lat: 0, lng: 0 }, zoom: 40, v: { lat: 0, lng: 0 } })), null, "zoom fora");
  assert.equal(lerCroqui(JSON.stringify({ centro: { lat: 95, lng: 0 }, zoom: 19, v: { lat: 0, lng: 0 } })), null, "lat fora");
});

test("o PDF reproduz o enquadramento e os marcadores do perito", () => {
  const qs = parametrosCroqui(lerCroqui(croquiOk)!);
  assert.equal(qs.get("center"), "-15.720000,-47.870000");
  assert.equal(qs.get("zoom"), "19");
  assert.equal(qs.get("size"), "600x300");
  assert.equal(qs.get("scale"), "2");
  assert.deepEqual(qs.getAll("markers"), [
    "color:blue|label:V|-15.720100,-47.870200",
    "color:red|label:O|-15.719900,-47.869800",
  ]);
});

test("cautelar v13: caracterização em blocos imóvel, obra e vistoria", () => {
  const html = montarHTML(
    laudo("VISTORIA_CAUTELAR", {
      imovelVistoriado: "Imóvel vizinho (lindeiro)",
      enderecoObra: "Rua Y, 2",
      tipoEdificacao: "Residencial unifamiliar",
      caracteristicasConstrutivas: "Concreto armado",
      autorizacaoAcesso: "Autorização verbal",
      areasNaoAcessadas: "Cobertura",
    }),
    "PERITO",
    null,
  );
  const i = (t: string) => html.indexOf(t);
  // Dentro do bloco, a ordem do grupo (não a do formulário).
  assert.ok(i("Residencial unifamiliar") < i("Concreto armado"));
  assert.ok(i("Imóvel vistoriado</td>") < i("Residencial unifamiliar"));
  assert.ok(i("Residencial unifamiliar") < i(">Obra</td>"));
  assert.ok(i(">Obra</td>") < i("Imóvel vizinho (lindeiro)"));
  assert.ok(i("Imóvel vizinho (lindeiro)") < i(">Vistoria</td>"));
  // Áreas não acessadas: só nas Ressalvas.
  assert.equal(html.split("Cobertura").length - 1, 1);
  assert.ok(html.includes("Áreas não acessadas durante a vistoria: Cobertura"));
});

test("áreas não acessadas ficam na caracterização quando as ressalvas são do perito", () => {
  const html = montarHTML(
    laudo("VISTORIA_CAUTELAR", { areasNaoAcessadas: "Cobertura" }, undefined, { limitacoes: "Minha ressalva." }),
    "PERITO",
    null,
  );
  assert.ok(html.includes('<td class="label">Áreas não acessadas durante a vistoria</td>'));
});

test("quadro-resumo: sem sistema em nenhum item, mostra o local ou sai a coluna", () => {
  const semNada = montarHTML(laudo("VISTORIA_CAUTELAR"), "PERITO", null);
  assert.ok(!/<th>Sistema<\/th>/.test(semNada) && !/<th>Local<\/th>/.test(semNada));
  const comLocal = montarHTML(laudo("VISTORIA_CAUTELAR", {}, [{ texto: "Fissura.", ambiente: "Muro de divisa" }]), "PERITO", null);
  assert.ok(/<th>Local<\/th>/.test(comLocal) && comLocal.includes("<td>Muro de divisa</td>"));
  const comSistema = montarHTML(laudo("VISTORIA_CAUTELAR", {}, [{ texto: "Fissura.", sistema: "Vedações" }]), "PERITO", null);
  assert.ok(/<th>Sistema<\/th>/.test(comSistema));
});

test("ressalva de documentação coerente com os documentos considerados", () => {
  const com = limitacoesDoTipo("VISTORIA_CAUTELAR", { documentosConsiderados: "Projeto de arquitetura" }, 13);
  assert.ok(com.some((t) => t.startsWith("Somente os documentos relacionados")));
  assert.ok(!com.some((t) => t.includes("não pôde ser considerada")));
  const sem = limitacoesDoTipo("VISTORIA_CAUTELAR", {}, 13);
  assert.ok(sem.some((t) => t.includes("não pôde ser considerada")));
  const antigo = limitacoesDoTipo("VISTORIA_CAUTELAR", { documentosConsiderados: "Projeto" }, 12);
  assert.ok(antigo.some((t) => t.includes("não pôde ser considerada")), "v12 mantém o texto");
});

test("emissões v12 mantêm caracterização, quadro e ressalvas como saíram", () => {
  const l = laudo("VISTORIA_CAUTELAR", { tipoEdificacao: "Casa", areasNaoAcessadas: "Cobertura", documentosConsiderados: "Projeto" });
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = 12;
  const html = montarHTML({ ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PERITO", null);
  assert.ok(!html.includes('class="grupo"'));
  assert.ok(/<th>Sistema<\/th>/.test(html));
  assert.equal(html.split("Cobertura").length - 1, 2);
  assert.ok(html.includes("não pôde ser considerada"));
});
