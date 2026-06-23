const { join } = require("path");

/**
 * Mantém o navegador do Puppeteer DENTRO do diretório do projeto.
 *
 * No Render (e na maioria das PaaS) o cache padrão em ~/.cache/puppeteer
 * baixado no build não persiste até o runtime. Colocando o cache no próprio
 * projeto, o Chrome instalado no `postinstall` continua disponível em produção,
 * e `puppeteer.executablePath()` resolve o caminho correto automaticamente —
 * sem precisar fixar um executablePath específico do SO.
 */
module.exports = {
  cacheDirectory: join(__dirname, ".cache", "puppeteer"),
};
