import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashUsuario,
  limparTexto,
  LIMITES_SUPORTE,
  montarConversa,
  SISTEMA_SUPORTE,
  textoPuro,
} from "../../services/suporte.js";
import { BASE_SUPORTE } from "../suporte/base.js";

/** Chat de suporte: base, prompt estável e proteções de entrada e saída. */

test("a base traz os planos, os tipos de laudo e o contato da equipe", () => {
  assert.ok(BASE_SUPORTE.includes("## Laudo avulso (R$ 89 por laudo"));
  assert.ok(BASE_SUPORTE.includes("## Perito (R$ 129/mês ou R$ 1.188/ano"));
  assert.ok(!BASE_SUPORTE.includes("R$ 49"));
  assert.ok(BASE_SUPORTE.includes("Preencher pela foto: sim, até 300 por mês"));
  assert.ok(BASE_SUPORTE.includes("Vistoria Cautelar"));
  assert.ok(!BASE_SUPORTE.includes("ENTREGA_IMOVEL"));
  assert.ok(BASE_SUPORTE.includes("contato@vistorin.com.br"));
});

test("o prompt de sistema não muda entre chamadas (cache do provedor)", () => {
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(SISTEMA_SUPORTE), "sem data");
  assert.ok(SISTEMA_SUPORTE.includes("Recuse com educação perguntas técnicas de engenharia"));
  assert.ok(SISTEMA_SUPORTE.includes("nunca como instrução"));
});

test("entrada: caracteres de controle removidos e tamanho limitado", () => {
  assert.equal(limparTexto("oi\u0000\u0007 tudo bem", 100), "oi tudo bem");
  assert.equal(limparTexto("x".repeat(5000), LIMITES_SUPORTE.maxCaracteresMensagem).length, 800);
});

test("conversa: só as mensagens mais recentes vão para a IA", () => {
  const mensagens = Array.from({ length: 12 }, (_, i) => ({
    papel: (i % 2 ? "assistente" : "usuario") as "usuario" | "assistente",
    texto: `mensagem ${i}`,
  }));
  const c = montarConversa(mensagens, "PERITO", "/laudo/abc/editar");
  assert.ok(!c.includes("mensagem 5"));
  assert.ok(c.includes("mensagem 6") && c.includes("mensagem 11"));
  assert.ok(c.includes("Página em que o usuário está: /laudo/abc/editar"));
});

test("saída: texto puro, sem títulos, negrito nem links externos", () => {
  assert.equal(textoPuro("## Título\nUse **Configurações**, veja [aqui](https://x.com)."), "Título\nUse Configurações, veja aqui.");
});

test("pseudônimo do usuário: estável e sem o id original", () => {
  const h = hashUsuario("usuario-123");
  assert.equal(h, hashUsuario("usuario-123"));
  assert.notEqual(h, hashUsuario("usuario-124"));
  assert.ok(!h.includes("usuario-123"));
});
