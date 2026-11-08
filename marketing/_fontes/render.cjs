/**
 * Gera os PNGs a partir dos HTMLs desta pasta.
 *
 *   node marketing/_fontes/render.cjs <arquivo.html> [largura] [altura]
 *
 * Cada <section> com id vira um PNG `<id>.png` em marketing/_fontes/saida/.
 * Páginas sem <section> (banner e miniatura do YouTube) viram um PNG da página
 * inteira no tamanho informado. Depois, renomeie e mova para a pasta certa.
 *
 * Precisa do Puppeteer da raiz do monorepo e do Chrome no cache:
 *   PUPPETEER_CACHE_DIR="C:/Users/Marcelo/.cache/puppeteer"
 */
const path = require("path");
const fs = require("fs");
const puppeteer = require(path.resolve(__dirname, "../../node_modules/puppeteer"));

const [arquivo, largura = "1080", altura = "1920"] = process.argv.slice(2);
if (!arquivo) throw new Error("Informe o HTML. Ex.: node render.cjs instagram-feed.html");

(async () => {
  const saida = path.resolve(__dirname, "saida");
  fs.mkdirSync(saida, { recursive: true });
  const b = await puppeteer.launch({ args: ["--allow-file-access-from-files"] });
  const p = await b.newPage();
  await p.setViewport({ width: +largura, height: +altura, deviceScaleFactor: 1 });
  const url = "file:///" + path.resolve(__dirname, arquivo).split(path.sep).join("/");
  await p.goto(url, { waitUntil: "networkidle0" });
  await p.evaluate(() => document.fonts.ready);

  const secoes = await p.$$("section[id]");
  if (secoes.length) {
    for (const el of secoes) {
      const id = await el.evaluate((e) => e.id);
      await el.screenshot({ path: path.join(saida, `${id}.png`), omitBackground: true });
      console.log("ok", id);
    }
  } else {
    const nome = path.basename(arquivo, ".html");
    await p.screenshot({ path: path.join(saida, `${nome}.png`) });
    console.log("ok", nome);
  }
  await b.close();
})();
