/**
 * Escrita de `conteudoGerado`.
 *
 * O campo é escrito por vários pontos independentes da tela — conclusão,
 * limitações, ART/RRT, constatações removidas — e cada um envia só a sua parte.
 * Substituir o JSON inteiro fazia um apagar o outro, e passaria a apagar
 * também o registro de emissão, destruindo o snapshot que garante a
 * imutabilidade do laudo já emitido.
 *
 * Merge raso, com duas regras:
 *  - `null` remove a chave explicitamente (a string vazia é um valor, não uma
 *    remoção);
 *  - `emissao` nunca vem do cliente. Só a rota de geração de PDF a escreve.
 */
export function mesclarConteudoGerado(
  atual: unknown,
  entrada: Record<string, unknown>,
): Record<string, unknown> {
  const base = { ...((atual as Record<string, unknown>) ?? {}) };
  const { emissao: _somenteBackend, ...limpo } = entrada;

  for (const [chave, valor] of Object.entries(limpo)) {
    if (valor === null) delete base[chave];
    else base[chave] = valor;
  }
  return base;
}
