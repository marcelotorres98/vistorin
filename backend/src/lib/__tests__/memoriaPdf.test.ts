import { test } from "node:test";
import assert from "node:assert/strict";
import { criarFilaUnica } from "../filaUnica.js";
import { fotoParaPdf, semHeic } from "../fotoPdf.js";
import { parametrosUpload } from "../../routes/uploads.js";

test("HEIC: o Cloudinary entrega JPG pela extensão; o resto não muda", () => {
  assert.equal(
    semHeic("https://res.cloudinary.com/minhaconta/image/upload/v1/foto.heif"),
    "https://res.cloudinary.com/minhaconta/image/upload/v1/foto.jpg",
  );
  const jpg = "https://res.cloudinary.com/minhaconta/image/upload/v1/foto.jpg";
  assert.equal(semHeic(jpg), jpg);
  assert.equal(semHeic("https://exemplo.com/x.heic"), "https://exemplo.com/x.heic", "fora do Cloudinary não mexe");
});

test("upload: só o HEIC é convertido para JPG na entrada", () => {
  assert.deepEqual(parametrosUpload("jpg", 1), {
    allowed_formats: "jpg,jpeg,png,webp,heic,heif",
    timestamp: 1,
    transformation: "f_jpg,q_90",
  });
  assert.deepEqual(parametrosUpload(undefined, 1), { allowed_formats: "jpg,jpeg,png,webp,heic,heif", timestamp: 1 });
});

process.env.CLOUDINARY_URL = "cloudinary://chave:segredo@minhaconta";

test("fila única: uma tarefa por vez, na ordem, e uma falha não trava a fila", async () => {
  const fila = criarFilaUnica();
  let rodando = 0;
  let pico = 0;
  const ordem: number[] = [];
  const tarefa = (n: number, falha = false) => () =>
    new Promise<number>((resolve, reject) => {
      rodando++;
      pico = Math.max(pico, rodando);
      setTimeout(() => {
        rodando--;
        ordem.push(n);
        if (falha) reject(new Error("Chrome caiu"));
        else resolve(n);
      }, 10);
    });

  const a = fila.executar(tarefa(1));
  const b = fila.executar(tarefa(2, true));
  const c = fila.executar(tarefa(3));
  assert.equal(fila.pendentes, 3);

  assert.equal(await a, 1);
  await assert.rejects(b, /Chrome caiu/);
  assert.equal(await c, 3);
  assert.equal(pico, 1, "nunca duas ao mesmo tempo");
  assert.deepEqual(ordem, [1, 2, 3]);
  assert.equal(fila.pendentes, 0);
});

test("v16: foto do PDF limitada a 1600 px; até a v15, o original", () => {
  const url = "https://res.cloudinary.com/minhaconta/image/upload/v1700000000/abcdefghij0123456789.jpg";
  assert.equal(
    fotoParaPdf(url, 16),
    "https://res.cloudinary.com/minhaconta/image/upload/c_limit,w_1600,h_1600,q_85/v1700000000/abcdefghij0123456789.jpg",
  );
  assert.equal(fotoParaPdf(url, 15), url, "documento emitido não muda");
  assert.equal(
    fotoParaPdf("https://res.cloudinary.com/minhaconta/image/upload/w_4000,c_scale/v1/a.jpg", 16),
    "https://res.cloudinary.com/minhaconta/image/upload/w_4000,c_scale/c_limit,w_1600,h_1600,q_85/v1/a.jpg",
    "o limite entra por último na cadeia",
  );
  assert.equal(
    fotoParaPdf("https://res.cloudinary.com/minhaconta/image/upload/a.jpg", 16),
    "https://res.cloudinary.com/minhaconta/image/upload/c_limit,w_1600,h_1600,q_85/a.jpg",
    "sem versão na URL",
  );
  assert.equal(
    fotoParaPdf("https://res.cloudinary.com/minhaconta/image/upload/v1/a.HEIC", 15),
    "https://res.cloudinary.com/minhaconta/image/upload/v1/a.jpg",
    "HEIC sai como JPG em qualquer versão (o Chrome não exibe HEIC)",
  );
  const outra = "https://exemplo.com/image/upload/a.jpg";
  assert.equal(fotoParaPdf(outra, 16), outra, "fora do Cloudinary da conta não mexe (e o Chrome bloqueia)");
});
