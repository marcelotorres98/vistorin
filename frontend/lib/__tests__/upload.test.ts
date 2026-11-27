import { test } from "node:test";
import assert from "node:assert/strict";
import { assinadorComCache, ehHeic, emLote, type AssinaturaUpload } from "../cloudinary";
import { cloudinaryLoader } from "../imagemCloudinary";

const assinatura = (n: number): AssinaturaUpload => ({
  cloudName: "c",
  apiKey: "k",
  timestamp: n,
  allowedFormats: "jpg",
  assinatura: `s${n}`,
});

test("lote de fotos: uma assinatura para todas (o limite é 60 por minuto)", async () => {
  let pedidos = 0;
  const assinar = assinadorComCache(async () => assinatura(++pedidos));
  const r = await Promise.all(Array.from({ length: 80 }, () => assinar()));
  assert.equal(pedidos, 1);
  assert.ok(r.every((a) => a.assinatura === "s1"));
  // HEIC usa outra assinatura (com a conversão para JPG), também reaproveitada.
  await assinar({ converter: "jpg" });
  await assinar({ converter: "jpg" });
  assert.equal(pedidos, 2);
});

test("assinatura que falhou é pedida de novo", async () => {
  let pedidos = 0;
  const assinar = assinadorComCache(async () => {
    pedidos++;
    if (pedidos === 1) throw new Error("API 503");
    return assinatura(pedidos);
  });
  await assert.rejects(assinar());
  assert.equal((await assinar()).assinatura, "s2");
});

test("envio em lote: no máximo 3 ao mesmo tempo, na ordem, e uma falha não derruba as outras", async () => {
  let rodando = 0;
  let pico = 0;
  const progresso: number[] = [];
  const r = await emLote(
    Array.from({ length: 10 }, (_, i) => i),
    async (i) => {
      rodando++;
      pico = Math.max(pico, rodando);
      await new Promise((ok) => setTimeout(ok, 5));
      rodando--;
      if (i === 4) throw new Error("falhou");
      return i * 10;
    },
    3,
    (feitas) => progresso.push(feitas),
  );
  assert.equal(pico, 3);
  assert.equal(r.length, 10);
  assert.deepEqual(r[4], { ok: false, erro: new Error("falhou") });
  assert.deepEqual(r[9], { ok: true, valor: 90 });
  assert.equal(r.filter((x) => x.ok).length, 9);
  assert.equal(progresso.at(-1), 10);
});

test("HEIC reconhecido pelo tipo ou pela extensão", () => {
  assert.ok(ehHeic(new File([], "IMG_1.HEIC")));
  assert.ok(ehHeic(new File([], "foto", { type: "image/heif" })));
  assert.ok(!ehHeic(new File([], "foto.jpg", { type: "image/jpeg" })));
});

test("miniatura pelo Cloudinary: tamanho pedido como última transformação", () => {
  assert.equal(
    cloudinaryLoader({ src: "https://res.cloudinary.com/conta/image/upload/v17/abc.heic", width: 384 }),
    "https://res.cloudinary.com/conta/image/upload/c_limit,w_384,q_auto,f_auto/v17/abc.heic",
  );
  assert.equal(
    cloudinaryLoader({ src: "https://res.cloudinary.com/conta/image/upload/abc.jpg", width: 256, quality: 70 }),
    "https://res.cloudinary.com/conta/image/upload/c_limit,w_256,q_70,f_auto/abc.jpg",
  );
  assert.equal(cloudinaryLoader({ src: "/logo.png", width: 100 }), "/logo.png");
});
