import { Router } from "express";
import { z } from "zod";
import axios from "axios";
import { comUsuario } from "../middleware/auth.js";
import { limitarUso, TETOS } from "../middleware/limiteUso.js";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { planoPago } from "../lib/acesso.js";
import { resumoCreditos } from "../lib/creditos.js";
import { ZOOM_MAX, ZOOM_MIN } from "../lib/croqui.js";

export const mapasRouter = Router();
// A busca de endereço e o croqui da cautelar valem para todos os planos: o
// croqui é item mínimo do laudo (IBAPE/SP 2025, 7-g) e o plano limita a
// assistência, nunca o documento. Autocomplete e o mapa simples de
// localização são da assinatura, do teste e do laudo avulso.
mapasRouter.use(comUsuario, limitarUso("mapas", TETOS.mapas));

/**
 * O mapa vale para quem assina e para quem tem (ou terá, ao criar o laudo) o
 * teste ou um crédito avulso. A etapa 1 roda antes de o laudo existir, por isso
 * a regra é da conta, não do laudo.
 */
async function mapaDoPlano(req: Request, res: Response, next: NextFunction) {
  const u = req.usuario!;
  if (planoPago(u) || !u.testeUsadoEm) return next();
  const [creditos, liberado] = await Promise.all([
    resumoCreditos(u.id),
    prisma.laudo.findFirst({
      where: { usuarioId: u.id, liberacao: { in: ["TESTE", "AVULSO"] } },
      select: { id: true },
    }),
  ]);
  if (creditos.disponiveis > 0 || liberado) return next();
  res.status(403).json({ erro: "Recurso não disponível no seu plano", recurso: "googleMaps", plano: u.plano });
}

function mapsKey(): string {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new Error("GOOGLE_MAPS_API_KEY não configurada");
  return key;
}

// POST /api/mapas/buscar — geocoding do endereço
const buscarSchema = z.object({ endereco: z.string().min(3) });

mapasRouter.post("/buscar", async (req, res) => {
  const parse = buscarSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "Endereço inválido" });

  try {
    const { data } = await axios.get(
      "https://maps.googleapis.com/maps/api/geocode/json",
      {
        params: { address: parse.data.endereco, key: mapsKey(), language: "pt-BR", region: "br" },
      },
    );

    // ZERO_RESULTS é "não achei"; REQUEST_DENIED, OVER_QUERY_LIMIT etc. são
    // falha do serviço (chave, faturamento) — não podem virar culpa do usuário.
    if (data.status === "ZERO_RESULTS" || (data.status === "OK" && !data.results?.length)) {
      return res.status(404).json({ erro: "Endereço não encontrado", status: data.status });
    }
    if (data.status !== "OK") {
      console.error("Geocoding indisponível:", data.status, data.error_message);
      return res.status(503).json({ erro: "Mapa indisponível no momento", status: data.status });
    }

    const r = data.results[0];
    res.json({
      enderecoFormatado: r.formatted_address as string,
      latitude: r.geometry.location.lat as number,
      longitude: r.geometry.location.lng as number,
    });
  } catch (err) {
    console.error("Erro no geocoding:", err);
    res.status(502).json({ erro: "Falha ao consultar o Google Maps" });
  }
});

// POST /api/mapas/autocomplete — sugestões de endereço (Places Autocomplete)
const autocompleteSchema = z.object({ input: z.string().min(3) });

mapasRouter.post("/autocomplete", mapaDoPlano, async (req, res) => {
  const parse = autocompleteSchema.safeParse(req.body);
  if (!parse.success) return res.json({ sugestoes: [] });

  try {
    const { data } = await axios.get(
      "https://maps.googleapis.com/maps/api/place/autocomplete/json",
      {
        params: {
          input: parse.data.input,
          components: "country:br",
          language: "pt-BR",
          key: mapsKey(),
        },
      },
    );

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      console.error("Autocomplete status:", data.status, data.error_message);
      return res.status(502).json({ erro: "Falha no autocomplete" });
    }

    const sugestoes = (data.predictions ?? []).map((p: { description: string; place_id: string }) => ({
      descricao: p.description,
      placeId: p.place_id,
    }));
    res.json({ sugestoes });
  } catch (err) {
    console.error("Erro no autocomplete:", err);
    res.status(502).json({ erro: "Falha ao consultar o Google Maps" });
  }
});

// GET /api/mapas/imagem?lat=&lng=&zoom=17&size=600x300 — proxy da Static API
const imagemSchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  zoom: z.coerce.number().default(17),
  size: z.string().default("600x300"),
});

mapasRouter.get("/imagem", mapaDoPlano, async (req, res) => {
  const parse = imagemSchema.safeParse(req.query);
  if (!parse.success) return res.status(400).json({ erro: "Parâmetros inválidos" });
  const { lat, lng, zoom, size } = parse.data;

  try {
    const { data } = await axios.get(
      "https://maps.googleapis.com/maps/api/staticmap",
      {
        params: {
          center: `${lat},${lng}`,
          zoom,
          size,
          maptype: "roadmap",
          markers: `color:red|${lat},${lng}`,
          key: mapsKey(),
        },
        responseType: "arraybuffer",
      },
    );
    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "private, max-age=86400");
    res.send(Buffer.from(data));
  } catch (err) {
    console.error("Erro na imagem do mapa:", err);
    res.status(502).json({ erro: "Falha ao gerar imagem do mapa" });
  }
});

// GET /api/mapas/croqui?lat=&lng=&zoom= — mapa SEM marcadores para o editor do
// croqui: o perito posiciona V e O por cima, e o PDF repete este enquadramento
// (mesmo centro, zoom, tamanho e escala — ver lib/croqui.ts).
const croquiSchema = z.object({
  lat: z.coerce.number().min(-85).max(85),
  lng: z.coerce.number().min(-180).max(180),
  zoom: z.coerce.number().int().min(ZOOM_MIN).max(ZOOM_MAX),
});

mapasRouter.get("/croqui", async (req, res) => {
  const parse = croquiSchema.safeParse(req.query);
  if (!parse.success) return res.status(400).json({ erro: "Parâmetros inválidos" });
  const { lat, lng, zoom } = parse.data;
  try {
    const { data } = await axios.get("https://maps.googleapis.com/maps/api/staticmap", {
      params: { center: `${lat},${lng}`, zoom, size: "600x300", scale: 2, maptype: "roadmap", key: mapsKey() },
      responseType: "arraybuffer",
    });
    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "private, max-age=86400");
    res.send(Buffer.from(data));
  } catch (err) {
    console.error("Erro na imagem do croqui:", err);
    res.status(502).json({ erro: "Falha ao gerar o mapa do croqui" });
  }
});
