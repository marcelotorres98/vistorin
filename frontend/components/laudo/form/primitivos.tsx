"use client";

import { useState, type ReactNode } from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Primitivos do formulário do laudo (escopo .vt-form, ver globals.css).
 *
 * Identidade Industry: canto reto, fio hairline, aço como única cor de marca.
 * O que muda em relação aos componentes genéricos é a leitura: rótulo maior,
 * opção em texto corrido (não em caixa alta) e alvo de toque de 44px.
 */

/** Rótulo de campo, com marca de obrigatório e complemento à direita. */
export function Rotulo({
  children,
  htmlFor,
  obrigatorio,
  opcional,
  direita,
  className,
}: {
  children: ReactNode;
  htmlFor?: string;
  obrigatorio?: boolean;
  /** Mostra "opcional" em vez de nada — só onde a dúvida é real. */
  opcional?: boolean;
  direita?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-3 gap-y-1", className)}>
      <label htmlFor={htmlFor} className="vt-rotulo">
        {children}
        {obrigatorio && (
          <span className="ml-1 text-estado-erro" aria-label="obrigatório">
            *
          </span>
        )}
        {opcional && (
          <span className="ml-1.5 font-sans text-[12px] font-normal normal-case tracking-normal text-cinza-600">
            opcional
          </span>
        )}
      </label>
      {direita}
    </div>
  );
}

/** Texto de ajuda. Acima de ~170 caracteres recolhe em duas linhas. */
export function Ajuda({ children, className }: { children: string; className?: string }) {
  const [aberto, setAberto] = useState(false);
  const longo = children.length > 230;
  return (
    <p className={cn("vt-ajuda", className)}>
      <span className={cn(longo && !aberto && "line-clamp-2")}>{children}</span>
      {longo && (
        <button
          type="button"
          onClick={() => setAberto((a) => !a)}
          className="mt-0.5 block font-medium text-aco-700 underline-offset-2 hover:underline"
        >
          {aberto ? "Ver menos" : "Ver mais"}
        </button>
      )}
    </p>
  );
}

/** Campo: rótulo, controle e ajuda, sempre na mesma ordem e no mesmo ritmo. */
export function Campo({
  rotulo,
  htmlFor,
  obrigatorio,
  opcional,
  ajuda,
  erro,
  direita,
  children,
  className,
}: {
  rotulo: ReactNode;
  htmlFor?: string;
  obrigatorio?: boolean;
  opcional?: boolean;
  ajuda?: string;
  erro?: string | null;
  direita?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Rotulo htmlFor={htmlFor} obrigatorio={obrigatorio} opcional={opcional} direita={direita}>
        {rotulo}
      </Rotulo>
      {children}
      {erro ? (
        <p role="alert" className="text-[13px] font-medium text-estado-erro">
          {erro}
        </p>
      ) : (
        ajuda && <Ajuda>{ajuda}</Ajuda>
      )}
    </div>
  );
}

/**
 * Seção do formulário: prancha branca com cabeçalho numerado.
 * `progresso` mostra os obrigatórios preenchidos — a pessoa vê o que falta sem
 * precisar clicar em "Próximo" para descobrir.
 */
export function Secao({
  id,
  numero,
  titulo,
  descricao,
  progresso,
  acoes,
  children,
  className,
}: {
  id?: string;
  numero?: string;
  titulo: string;
  descricao?: string;
  progresso?: { feitos: number; total: number };
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const completo = progresso && progresso.total > 0 && progresso.feitos >= progresso.total;
  return (
    <section id={id} className={cn("blueprint scroll-mt-6 bg-white", className)}>
      <i className="corner tr" aria-hidden="true" />
      <i className="corner br" aria-hidden="true" />
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-fio px-5 py-3.5 sm:px-6">
        {numero && (
          <span className="flex h-7 min-w-7 items-center justify-center border border-aco-900 px-1 font-display text-[13px] font-semibold tabular-nums text-aco-900">
            {numero}
          </span>
        )}
        <h3 className="font-display text-[19px] font-semibold leading-tight text-tinta">{titulo}</h3>
        <div className="ml-auto flex items-center gap-3">
          {progresso && progresso.total > 0 && (
            <span
              className={cn(
                "flex items-center gap-1.5 font-display text-[11.5px] font-semibold uppercase tracking-[0.12em]",
                completo ? "text-estado-gerado" : "text-cinza-600",
              )}
            >
              {completo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              {completo ? "Completo" : `${progresso.feitos} de ${progresso.total} obrigatórios`}
            </span>
          )}
          {acoes}
        </div>
      </header>
      {descricao && <p className="vt-ajuda border-b border-fio bg-papel/60 px-5 py-2.5 sm:px-6">{descricao}</p>}
      <div className="px-5 py-6 sm:px-6">{children}</div>
    </section>
  );
}

/** "Nível 1 — externa" → título e complemento, para dar hierarquia à opção. */
function partes(opcao: string): [string, string | null] {
  const i = opcao.indexOf(" — ");
  return i === -1 ? [opcao, null] : [opcao.slice(0, i), opcao.slice(i + 3)];
}

/** Escolha única em segmentos — para poucas opções curtas. */
export function Segmentado({
  id,
  valor,
  opcoes,
  onChange,
  rotulos,
  className,
}: {
  id?: string;
  valor: string;
  opcoes: string[];
  onChange: (v: string) => void;
  /** Texto exibido por opção, quando difere do valor gravado. */
  rotulos?: Record<string, string>;
  className?: string;
}) {
  return (
    <RadioGroupPrimitive.Root id={id} value={valor} onValueChange={onChange} className={cn("vt-seg", className)}>
      {opcoes.map((o) => (
        <RadioGroupPrimitive.Item key={o} value={o}>
          {rotulos?.[o] ?? o}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}

/** Escolha única em linhas — para opções longas ou com explicação. */
export function OpcoesLinha({
  id,
  valor,
  opcoes,
  onChange,
  colunas = 1,
  descricoes,
}: {
  id?: string;
  valor: string;
  opcoes: string[];
  onChange: (v: string) => void;
  colunas?: 1 | 2;
  /** Explicação por opção; com ela, o texto da opção vira o título inteiro. */
  descricoes?: Record<string, string>;
}) {
  return (
    <RadioGroupPrimitive.Root
      id={id}
      value={valor}
      onValueChange={onChange}
      className={cn("grid gap-2", colunas === 2 && "sm:grid-cols-2")}
    >
      {opcoes.map((o) => {
        const [titulo, complemento] = descricoes?.[o] ? [o, descricoes[o]] : partes(o);
        return (
          <RadioGroupPrimitive.Item key={o} value={o} className="vt-opcao">
            <span className="vt-marca">
              <span className="vt-marca-ponto" />
            </span>
            <span className="min-w-0">
              <span className={cn("block", complemento && "font-medium")}>{titulo}</span>
              {complemento && <span className="block text-[13.5px] text-cinza-700">{complemento}</span>}
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

/** Escolha múltipla em linhas marcáveis. */
export function OpcoesMultiplas({
  id,
  valores,
  opcoes,
  onChange,
}: {
  id?: string;
  valores: string[];
  opcoes: string[];
  onChange: (v: string[]) => void;
}) {
  const todas = opcoes.length > 5;

  // "Outros": o que foi marcado e não está na lista. Vai para o laudo como
  // qualquer outro item (o valor gravado é o próprio texto); mais de um se
  // separa com ponto e vírgula.
  const separar = (t: string) => t.split(";").map((x) => x.trim()).filter(Boolean);
  const daLista = valores.filter((v) => opcoes.includes(v));
  const outros = valores.filter((v) => !opcoes.includes(v));
  const [textoOutros, setTextoOutros] = useState(outros.join("; "));
  const [outrosAberto, setOutrosAberto] = useState(outros.length > 0);
  // Valor mudou por fora (laudo carregado, "Limpar"): acompanha.
  if (separar(textoOutros).join("|") !== outros.join("|")) {
    setTextoOutros(outros.join("; "));
    if (outros.length > 0 && !outrosAberto) setOutrosAberto(true);
  }

  return (
    <div id={id} role="group" className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {opcoes.map((o) => {
          const marcado = valores.includes(o);
          return (
            <button
              key={o}
              type="button"
              role="checkbox"
              aria-checked={marcado}
              onClick={() => onChange(marcado ? valores.filter((x) => x !== o) : [...valores, o])}
              className="vt-opcao"
            >
              <span className="vt-marca">{marcado && <Check className="h-3 w-3" strokeWidth={3.5} />}</span>
              <span className="min-w-0">{o}</span>
            </button>
          );
        })}

        {/* Sempre por último: o que a lista não previu. */}
        <div className={cn("flex flex-col gap-2 sm:flex-row", outrosAberto && "sm:col-span-2")}>
          <button
            type="button"
            role="checkbox"
            aria-checked={outrosAberto}
            onClick={() => {
              if (outrosAberto) onChange(daLista);
              setOutrosAberto(!outrosAberto);
            }}
            className={cn("vt-opcao", outrosAberto && "sm:w-auto sm:shrink-0")}
          >
            <span className="vt-marca">{outrosAberto && <Check className="h-3 w-3" strokeWidth={3.5} />}</span>
            <span>Outros</span>
          </button>
          {outrosAberto && (
            <input
              type="text"
              autoFocus={outros.length === 0}
              aria-label="Outros — descreva"
              value={textoOutros}
              placeholder="Descreva (separe mais de um com ponto e vírgula)"
              onChange={(e) => {
                setTextoOutros(e.target.value);
                onChange([...daLista, ...separar(e.target.value)]);
              }}
              className="min-w-0 flex-1"
            />
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-cinza-700">
        <span>
          {valores.length === 0
            ? "Nenhum selecionado"
            : valores.length === 1
              ? "1 selecionado"
              : `${valores.length} selecionados`}
        </span>
        {todas && daLista.length < opcoes.length && (
          <button type="button" onClick={() => onChange([...opcoes, ...outros])} className="font-medium text-aco-700 hover:underline">
            Marcar todos
          </button>
        )}
        {valores.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="font-medium text-aco-700 hover:underline">
            Limpar
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Vários campos com a MESMA escala (as condições pré-existentes da cautelar,
 * a avaliação da manutenção da inspeção): uma linha por item, a escala ao
 * lado. Antes eram cinco blocos de quatro opções empilhadas.
 */
export function MatrizEscala({
  linhas,
  opcoes,
  rotulos,
  onChange,
}: {
  linhas: { id: string; rotulo: string; obrigatorio?: boolean; valor: string; ajuda?: string }[];
  opcoes: string[];
  rotulos?: Record<string, string>;
  onChange: (id: string, v: string) => void;
}) {
  return (
    <div className="border border-fio">
      {linhas.map((l, i) => (
        <div
          key={l.id}
          className={cn(
            "grid items-center gap-x-5 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
            i > 0 && "border-t border-fio",
            !l.valor && l.obrigatorio && "bg-papel/50",
          )}
        >
          <div className="min-w-0">
            <p className="text-[15px] leading-snug text-tinta">
              {l.rotulo}
              {l.obrigatorio && <span className="ml-1 text-estado-erro">*</span>}
            </p>
            {l.ajuda && <p className="vt-ajuda mt-0.5">{l.ajuda}</p>}
          </div>
          <Segmentado valor={l.valor} opcoes={opcoes} rotulos={rotulos} onChange={(v) => onChange(l.id, v)} />
        </div>
      ))}
    </div>
  );
}
