"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, MessageCircleQuestion, Send, X } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Mensagem {
  papel: "usuario" | "assistente";
  texto: string;
  erro?: boolean;
}

const CONTATO = "contato@vistorin.com.br";
const MAX_CARACTERES = 800;
const CHAVE_SESSAO = "vistorin_chat_suporte";

const SUGESTOES = [
  "Como coloco a minha logo no PDF?",
  "Como corrijo um laudo já emitido?",
  "Como funciona o preencher pela foto?",
  "Como cancelo a assinatura?",
];

const BOAS_VINDAS: Mensagem = {
  papel: "assistente",
  texto:
    "Olá! Tiro dúvidas sobre o uso do Vistorin: telas, recursos, planos e PDF. Análise técnica de engenharia fica com o responsável técnico.",
};

function lerConversaSalva(): Mensagem[] {
  if (typeof window === "undefined") return [];
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO) ?? "[]");
    return Array.isArray(salvo)
      ? salvo.filter((m) => (m?.papel === "usuario" || m?.papel === "assistente") && typeof m.texto === "string")
      : [];
  } catch {
    return [];
  }
}

/** Telas com a barra fixa de ações embaixo: o botão sobe para não cobri-la. */
function temBarraFixa(pathname: string | null) {
  return !!pathname && (/^\/novo-laudo\/[^/]+$/.test(pathname) || /^\/laudo\/[^/]+\/editar$/.test(pathname));
}

/**
 * Chat de suporte (só no app logado): dúvidas de uso respondidas pela IA a
 * partir da base do próprio Vistorin. O texto é exibido como texto puro —
 * nada de HTML vindo da IA. A conversa dura a sessão do navegador.
 */
export function ChatSuporte() {
  const api = useApi();
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  // Retoma a conversa da sessão do navegador (conveniência; pode falhar sem
  // problema). As mensagens só aparecem com o painel aberto, então ler aqui
  // não desencontra o HTML do servidor.
  const [mensagens, setMensagens] = useState<Mensagem[]>(lerConversaSalva);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(mensagens.slice(-20)));
    } catch {
      /* idem */
    }
  }, [mensagens]);

  useEffect(() => {
    if (aberto) fim.current?.scrollIntoView({ block: "end" });
  }, [mensagens, enviando, aberto]);

  useEffect(() => {
    if (!aberto) return;
    campo.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [aberto]);

  async function enviar(pergunta: string) {
    const limpa = pergunta.trim().slice(0, MAX_CARACTERES);
    if (!limpa || enviando) return;
    const historico = [...mensagens.filter((m) => !m.erro), { papel: "usuario" as const, texto: limpa }];
    setMensagens((m) => [...m, { papel: "usuario", texto: limpa }]);
    setTexto("");
    setEnviando(true);
    try {
      const r = await api.post<{ resposta: string }>("/api/suporte/chat", {
        mensagens: historico.slice(-20).map(({ papel, texto }) => ({ papel, texto })),
        pagina: pathname ?? undefined,
      });
      setMensagens((m) => [...m, { papel: "assistente", texto: r.resposta }]);
    } catch (err) {
      setMensagens((m) => [
        ...m,
        {
          papel: "assistente",
          erro: true,
          texto:
            mensagemDoErro(err) ??
            `Não consegui responder agora. Tente de novo em instantes ou escreva para ${CONTATO}.`,
        },
      ]);
    } finally {
      setEnviando(false);
    }
  }

  const exibidas = [BOAS_VINDAS, ...mensagens];
  const elevado = temBarraFixa(pathname);

  return (
    <div
      className={cn(
        "fixed right-4 z-30 flex flex-col items-end gap-3 md:right-6",
        elevado ? "bottom-24" : "bottom-4 md:bottom-6",
      )}
    >
      {aberto && (
        <section
          role="dialog"
          aria-label="Dúvidas sobre o Vistorin"
          className="flex h-[min(560px,calc(100dvh-180px))] w-[calc(100vw-32px)] max-w-[380px] flex-col border border-fio-forte bg-papel shadow-xl rounded-lg overflow-hidden"
        >
          <header className="flex items-center gap-2 bg-aco-900 px-4 py-3 text-papel">
            <MessageCircleQuestion className="h-4 w-4 text-aco-300" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold leading-tight">Dúvidas sobre o Vistorin</p>
              <p className="text-[12px] text-aco-200">Respostas automáticas sobre o uso da ferramenta</p>
            </div>
            <button
              type="button"
              onClick={() => setAberto(false)}
              aria-label="Fechar o chat"
              className="flex h-9 w-9 items-center justify-center text-aco-200 hover:text-papel"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {exibidas.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[88%] whitespace-pre-wrap break-words px-3 py-2 text-[14px] leading-relaxed",
                  m.papel === "usuario"
                    ? "ml-auto bg-aco-900 text-papel"
                    : m.erro
                      ? "border border-estado-erro/40 bg-white text-tinta rounded-lg overflow-hidden"
                      : "border border-fio bg-white text-tinta rounded-lg overflow-hidden",
                )}
              >
                {m.texto}
              </div>
            ))}

            {mensagens.length === 0 && (
              <div className="flex flex-col items-start gap-2 pt-1">
                {SUGESTOES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => enviar(s)}
                    className="border border-aco/50 px-3 py-1.5 text-left text-[13px] text-aco-800 hover:bg-aco-100 rounded-md"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {enviando && (
              <div className="flex items-center gap-2 text-[13px] text-cinza-600">
                <Loader2 className="h-4 w-4 animate-spin" /> Escrevendo…
              </div>
            )}
            <div ref={fim} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
            className="border-t border-fio bg-white px-3 pb-2 pt-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={campo}
                value={texto}
                onChange={(e) => setTexto(e.target.value.slice(0, MAX_CARACTERES))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    enviar(texto);
                  }
                }}
                rows={2}
                maxLength={MAX_CARACTERES}
                placeholder="Escreva a sua dúvida…"
                aria-label="Sua dúvida"
                className="max-h-28 min-h-[44px] flex-1 resize-none border border-fio bg-papel px-3 py-2 text-[14px] text-tinta outline-none focus:border-aco rounded-md"
              />
              <button
                type="submit"
                disabled={!texto.trim() || enviando}
                aria-label="Enviar"
                className="flex h-11 w-11 shrink-0 items-center justify-center bg-aco text-papel transition-colors hover:bg-aco-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-cinza-600">
              Respostas geradas por IA; as perguntas ficam registradas para melhorar o atendimento.
              Fale com a equipe: <span className="font-tech">{CONTATO}</span>
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-label={aberto ? "Fechar o chat de dúvidas" : "Abrir o chat de dúvidas"}
        className="flex h-12 items-center gap-2 border border-aco-900 bg-aco-900 px-3.5 text-[14px] text-papel shadow-lg transition-colors hover:bg-aco-800 rounded-md"
      >
        {aberto ? <X className="h-5 w-5" /> : <MessageCircleQuestion className="h-5 w-5" />}
        <span className="hidden sm:inline">{aberto ? "Fechar" : "Dúvidas?"}</span>
      </button>
    </div>
  );
}
