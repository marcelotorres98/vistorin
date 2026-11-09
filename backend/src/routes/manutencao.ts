import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { executarManutencao } from "../services/manutencao.js";

/**
 * POST /api/manutencao/executar — rotina diária de guarda (PDFs e fotos).
 *
 * Chamada pelo GitHub Actions com o cabeçalho `x-chave-manutencao`
 * (= MANUTENCAO_KEY no Render e secret MANUTENCAO_KEY no GitHub).
 * Corpo opcional: { "simular": true } força a simulação.
 *
 * Responde só com contagens — nada de nomes, endereços ou URLs.
 */
export const manutencaoRouter = Router();

function chaveConfere(recebida: string | undefined, esperada: string): boolean {
  if (!recebida) return false;
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

manutencaoRouter.post("/executar", async (req, res) => {
  const esperada = process.env.MANUTENCAO_KEY;
  // Falha fechada: sem chave configurada, ninguém executa.
  if (!esperada) return res.status(503).json({ erro: "MANUTENCAO_KEY não configurada" });
  if (!chaveConfere(req.header("x-chave-manutencao"), esperada)) {
    return res.status(401).json({ erro: "Não autorizado" });
  }

  try {
    const resultado = await executarManutencao({ simular: req.body?.simular === true });
    console.log("[manutencao]", JSON.stringify(resultado));
    res.json(resultado);
  } catch (err) {
    console.error("[manutencao] falhou:", err);
    res.status(500).json({ erro: (err as Error).message });
  }
});
