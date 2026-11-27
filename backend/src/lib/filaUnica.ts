/**
 * Fila de execução única: uma tarefa por vez, na ordem de chegada.
 *
 * Usada no PDF: cada geração abre um Chrome inteiro (150–250 MB, fora as
 * fotos). Dois ao mesmo tempo estouravam os 512 MB do Render e reiniciavam o
 * serviço (26/11/2026). Com a fila, o segundo pedido espera alguns segundos.
 * Uma tarefa que falha não trava as seguintes.
 */
export function criarFilaUnica() {
  let ultima: Promise<unknown> = Promise.resolve();
  let pendentes = 0;
  return {
    executar<T>(tarefa: () => Promise<T>): Promise<T> {
      pendentes++;
      const vez = ultima.then(() => tarefa()).finally(() => {
        pendentes--;
      });
      ultima = vez.catch(() => undefined);
      return vez;
    },
    /** Tarefas na fila, contando a que está rodando. */
    get pendentes() {
      return pendentes;
    },
  };
}
