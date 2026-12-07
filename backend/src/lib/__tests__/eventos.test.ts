import { test } from "node:test";
import assert from "node:assert/strict";
import { limiteRetencaoEventos, registrarEvento } from "../eventos.js";

const base = { usuarioId: "u1", laudoId: "l1", numeroLaudo: "PE-2026-001", tipo: "LAUDO_PERICIAL", plano: "PERITO" } as const;

test("registra os metadados, sem aguardar a gravação", () => {
  let gravado: Record<string, unknown> | null = null;
  registrarEvento({ ...base, acao: "excluido", detalhe: { status: "RASCUNHO" } }, async (d) => {
    gravado = d as Record<string, unknown>;
  });
  assert.deepEqual(gravado, { ...base, acao: "excluido", detalhe: { status: "RASCUNHO" } });
});

test("falha ao gravar nunca derruba a ação registrada", async () => {
  const erros: unknown[] = [];
  const original = console.error;
  console.error = (...a: unknown[]) => void erros.push(a);
  try {
    assert.doesNotThrow(() => registrarEvento({ ...base, acao: "criado" }, () => Promise.reject(new Error("banco fora"))));
    assert.doesNotThrow(() =>
      registrarEvento({ ...base, acao: "criado" }, () => {
        throw new Error("síncrono");
      }),
    );
    await new Promise((r) => setImmediate(r));
  } finally {
    console.error = original;
  }
  assert.equal(erros.length, 2);
});

test("retenção de 12 meses", () => {
  assert.equal(limiteRetencaoEventos(new Date("2026-12-07T12:00:00Z")).toISOString(), "2025-12-07T12:00:00.000Z");
});
