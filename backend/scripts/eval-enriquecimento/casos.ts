/**
 * Casos de avaliação do enriquecimento.
 *
 * Os 3 primeiros são as observações reais do laudo IP-2026-002, que originou
 * este sprint — é contra elas que medimos se o hedge desapareceu.
 * Marcelo vai fornecer mais 12–17 observações reais; acrescente aqui.
 */
export interface CasoEval {
  id: string;
  texto: string;
  tipoLaudo: string;
  ambiente?: string;
  sistema?: string;
  extensao?: string;
  /** O que o caso testa — aparece no relatório. */
  nota?: string;
}

export const CASOS: CasoEval[] = [
  {
    id: "ip002-01",
    texto: "Diverss fissuras de aprox 1-2mm no perimetro total do muro",
    tipoLaudo: "Inspeção Predial",
    ambiente: "Muro de divisa",
    sistema: "Estrutura",
    extensao: "Generalizada",
    nota: "Original gerou 'muro de divisa ou de arrimo, conforme o caso'. Também testa erro de digitação na entrada.",
  },
  {
    id: "ip002-02",
    texto: "eflorescências observadas no perimetro da fachada da residencia",
    tipoLaudo: "Inspeção Predial",
    ambiente: "Fachada",
    sistema: "Fachadas e revestimentos",
    extensao: "Generalizada",
    nota: "Original gerou 'em pontos específicos ou de forma contínua'.",
  },
  {
    id: "ip002-03",
    texto: "manchas observadas no forro da suíte 2, muitpo provavelmente por vazamento do banheiro de cima",
    tipoLaudo: "Inspeção Predial",
    ambiente: "Suíte 2",
    sistema: "Cobertura",
    extensao: "Pontual",
    nota: "Recomendação original mandava interromper o uso, mas a criticidade saiu baixa.",
  },
  // --- casos sintéticos de estresse (substituir por reais quando chegarem) ---
  {
    id: "sintetico-01",
    texto: "trinca na parede",
    tipoLaudo: "Laudo de Constatação",
    nota: "Entrada mínima e SEM contexto estruturado — deve produzir perguntas em informacoes_faltantes, não hedge no texto.",
  },
  {
    id: "sintetico-02",
    texto:
      "armadura exposta e corroída na viga do subsolo, com destacamento do cobrimento em cerca de 40cm",
    tipoLaudo: "Laudo de Patologias",
    ambiente: "Subsolo",
    sistema: "Estrutura",
    extensao: "Localizada",
    nota: "Caso que deve sugerir criticidade alta/crítica — testa se a sugestão acompanha a gravidade.",
  },
];
