"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, FileInput, FileText, Loader2, Plus, Trash2, TriangleAlert } from "lucide-react";
import { importarDocx } from "@/lib/importarDocx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { cn } from "@/lib/utils";
import { marcacoesProvisorias } from "@/lib/textoProvisorio";
import {
  capitulosDaImportacao,
  importarTexto,
  MODELO,
  novoId,
  ORDEM_PADRAO,
  type Capitulo,
  type DestinoImportado,
  type Importacao,
  type Quesito,
} from "@/lib/pericial";

/**
 * Capítulos do Laudo Pericial: já vêm na ordem da norma, com a orientação de
 * cada um; o perito renomeia, reordena, exclui ou acrescenta. Quem já tem o
 * laudo pronto cola o texto e o Vistorin separa os capítulos.
 */
export function EditorCapitulos({
  capitulos,
  onChange,
}: {
  capitulos: Capitulo[];
  onChange: (c: Capitulo[]) => void;
}) {
  const [importando, setImportando] = useState(false);

  function atualizar(id: string, dados: Partial<Capitulo>) {
    onChange(capitulos.map((c) => (c.id === id ? { ...c, ...dados } : c)));
  }
  function mover(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= capitulos.length) return;
    const nova = [...capitulos];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    onChange(nova);
  }
  function remover(c: Capitulo) {
    if (c.texto.trim() && !window.confirm(`Excluir o capítulo "${c.titulo || "sem título"}" e o texto dele?`)) return;
    onChange(capitulos.filter((x) => x.id !== c.id));
  }
  function adicionar() {
    onChange([...capitulos, { id: novoId(), chave: "livre", titulo: "", texto: "" }]);
  }

  // Capítulos-padrão excluídos podem voltar.
  const ausentes = ORDEM_PADRAO.filter((k) => !capitulos.some((c) => c.chave === k));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setImportando((v) => !v)}>
          <FileInput />
          {importando ? "Fechar a importação" : "Importar texto pronto"}
        </Button>
        <span className="text-[13px] text-cinza-700">Já tem o laudo escrito? Cole o texto e o Vistorin separa os capítulos.</span>
      </div>

      {importando && (
        <PainelImportacao
          temTexto={capitulos.some((c) => c.texto.trim())}
          onAplicar={(caps) => {
            onChange(caps);
            setImportando(false);
          }}
        />
      )}

      {capitulos.map((c, i) => {
        const modelo = c.chave !== "livre" ? MODELO[c.chave] : null;
        return (
          <div key={c.id} className="border border-fio bg-white rounded-lg overflow-hidden">
            <div className="flex items-center gap-2 border-b border-fio bg-papel/60 px-3 py-2">
              <span className="flex h-7 min-w-7 items-center justify-center bg-aco-900 px-1 font-display text-[13px] font-semibold tabular-nums text-papel">
                {i + 1}
              </span>
              <Input
                aria-label={`Título do capítulo ${i + 1}`}
                className="vt-compacto h-9 flex-1 font-medium"
                value={c.titulo}
                placeholder={modelo?.titulo ?? "Título do capítulo"}
                onChange={(e) => atualizar(c.id, { titulo: e.target.value })}
              />
              {modelo?.opcional && (
                <span className="hidden text-[12.5px] text-cinza-600 sm:inline font-medium">opcional</span>
              )}
              <Button variant="ghost" size="icon" aria-label="Subir capítulo" disabled={i === 0} onClick={() => mover(i, -1)}>
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Descer capítulo"
                disabled={i === capitulos.length - 1}
                onClick={() => mover(i, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-cinza-600 hover:bg-estado-erro/10 hover:text-estado-erro"
                aria-label={`Excluir capítulo ${i + 1}`}
                onClick={() => remover(c)}
              >
                <Trash2 />
              </Button>
            </div>
            <div className="space-y-2 px-3 py-3">
              {modelo && <p className="vt-ajuda">{modelo.orientacao}</p>}
              {c.numeroOriginal && (
                <p className="text-[12px] text-cinza-600">
                  Importado do capítulo {c.numeroOriginal}: os subtítulos {c.numeroOriginal}.1, {c.numeroOriginal}.2… são renumerados no PDF.
                </p>
              )}
              <AutoTextarea
                aria-label={`Texto do capítulo ${i + 1}`}
                value={c.texto}
                placeholder={
                  c.chave === "ocorrencias"
                    ? "Opcional: texto de abertura. As fichas das ocorrências (etapa 3) entram logo abaixo."
                    : c.chave === "quesitos"
                      ? "Opcional: texto de abertura. Os quesitos e as respostas ficam na lista abaixo."
                      : "Escreva aqui. Títulos numerados (5.1, 5.2), listas e tabelas coladas do Word saem formatados no PDF."
                }
                onChange={(e) => atualizar(c.id, { texto: e.target.value })}
                className="min-h-[92px]"
              />
            </div>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={adicionar}>
          <Plus />
          Adicionar capítulo
        </Button>
        {ausentes.map((k) => (
          <Button
            key={k}
            variant="ghost"
            size="sm"
            onClick={() => onChange([...capitulos, { id: novoId(), chave: k, titulo: MODELO[k].titulo, texto: "" }])}
          >
            <Plus />
            {MODELO[k].titulo}
          </Button>
        ))}
      </div>
    </div>
  );
}

const DESTINOS: { valor: DestinoImportado; rotulo: string }[] = [
  ...ORDEM_PADRAO.map((k) => ({ valor: k as DestinoImportado, rotulo: MODELO[k].titulo })),
  { valor: "livre", rotulo: "Capítulo próprio (mantém o título)" },
  { valor: "ignorar", rotulo: "Não importar" },
];

/** Limite do arquivo do Word lido no navegador (o texto de um laudo cabe folgado). */
const MAX_DOCX_MB = 20;

function PainelImportacao({ temTexto, onAplicar }: { temTexto: boolean; onAplicar: (c: Capitulo[]) => void }) {
  const [texto, setTexto] = useState("");
  const [imp, setImp] = useState<Importacao | null>(null);
  const [arquivo, setArquivo] = useState<{ nome: string; imagens: number; modo: "estilos" | "numeracao" } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const entradaArquivo = useRef<HTMLInputElement>(null);
  // Só o que vai entrar no laudo: capítulos marcados "Não importar" (como o
  // encerramento com "[NOME DO RESPONSÁVEL]") não contam.
  const marcacoes = useMemo(
    () => (imp ? marcacoesProvisorias(imp.capitulos.filter((c) => c.destino !== "ignorar").map((c) => c.texto)) : []),
    [imp],
  );

  function aplicar() {
    if (!imp) return;
    if (temTexto && !window.confirm("Substituir os capítulos atuais pelo texto importado? O que estiver escrito nos capítulos será trocado.")) return;
    onAplicar(capitulosDaImportacao(imp));
  }

  async function lerArquivo(f: File) {
    setErroArquivo(null);
    if (/\.doc$/i.test(f.name)) {
      setErroArquivo("Arquivo .doc (Word antigo) não é lido. No Word, use Salvar como → Documento do Word (.docx).");
      return;
    }
    if (!/\.docx$/i.test(f.name)) {
      setErroArquivo("Envie um arquivo do Word (.docx).");
      return;
    }
    if (f.size > MAX_DOCX_MB * 1024 * 1024) {
      setErroArquivo(`O arquivo passa de ${MAX_DOCX_MB} MB. As fotos do documento não são importadas: salve uma cópia sem as imagens e tente de novo.`);
      return;
    }
    setLendo(true);
    try {
      const r = await importarDocx(f);
      setImp(r);
      setArquivo({ nome: f.name, imagens: r.imagens, modo: r.modo });
      setTexto("");
    } catch {
      setErroArquivo("Não foi possível ler este arquivo. Confira se ele abre no Word ou cole o texto abaixo.");
    } finally {
      setLendo(false);
    }
  }

  return (
    <div className="space-y-4 border border-aco/50 bg-aco-100/40 p-4 rounded-lg">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={entradaArquivo}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void lerArquivo(f);
          }}
        />
        <Button variant="accent" size="sm" disabled={lendo} onClick={() => entradaArquivo.current?.click()}>
          {lendo ? <Loader2 className="animate-spin" /> : <FileText />}
          {lendo ? "Lendo o arquivo…" : "Escolher arquivo do Word (.docx)"}
        </Button>
        <span className="text-[13px] text-cinza-700">
          O arquivo é lido aqui no seu navegador. Títulos, tabelas e listas do Word vêm com a estrutura.
        </span>
      </div>
      {erroArquivo && <p className="text-[14px] font-medium text-estado-erro">{erroArquivo}</p>}
      {arquivo && imp && (
        <p className="text-[13px] text-cinza-700">
          <strong className="text-tinta">{arquivo.nome}</strong>:{" "}
          {arquivo.modo === "estilos"
            ? "capítulos separados pelos títulos do Word."
            : "o documento não usa os estilos de título do Word; os capítulos foram separados pela numeração do texto."}
          {arquivo.imagens > 0 &&
            ` ${arquivo.imagens} ${arquivo.imagens === 1 ? "imagem do documento não foi importada" : "imagens do documento não foram importadas"}: envie as fotos nos anexos fotográficos (etapa 3).`}
        </p>
      )}
      <p className="text-[14px] text-cinza-800">
        Ou cole o laudo inteiro. Os capítulos são reconhecidos pelos títulos numerados de primeiro nível (1, 2, 3…); os
        subitens (5.1, 5.2…) ficam dentro do capítulo. Você confere antes de aplicar.
      </p>
      <AutoTextarea
        aria-label="Texto do laudo para importar"
        value={texto}
        placeholder="Cole aqui o texto do laudo (do Word, do Google Docs ou de outra ferramenta)."
        onChange={(e) => {
          setTexto(e.target.value);
          setImp(null);
          setArquivo(null);
        }}
        className="min-h-[160px] bg-white"
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="accent" size="sm" disabled={!texto.trim()} onClick={() => setImp(importarTexto(texto))}>
          Separar em capítulos
        </Button>
      </div>

      {imp && (
        <div className="space-y-3">
          {imp.capitulos.length === 0 ? (
            <p className="text-[14px] font-medium text-estado-erro">
              Nenhum capítulo numerado foi encontrado. Os títulos precisam começar com o número: &quot;1. Objeto&quot;, &quot;2.
              Metodologia&quot;…
            </p>
          ) : (
            <>
              <p className="text-[14px] font-medium text-tinta">
                {imp.capitulos.length} capítulos encontrados. Confira onde cada um entra:
              </p>
              <ol className="space-y-2">
                {imp.capitulos.map((c, i) => (
                  <li key={i} className="grid gap-2 border border-fio bg-white px-3 py-2 sm:grid-cols-[minmax(0,1fr)_260px] sm:items-center rounded-lg">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-tinta">
                        {c.numeroOriginal}. {c.tituloOriginal}
                      </p>
                      <p className="text-[12px] text-cinza-600">
                        {c.texto ? `${c.texto.length.toLocaleString("pt-BR")} caracteres` : "sem texto"}
                        {c.destino === "ignorar" && c.motivo ? ` · ${c.motivo}` : ""}
                      </p>
                    </div>
                    <select
                      aria-label={`Destino do capítulo ${c.numeroOriginal}`}
                      className="vt-compacto"
                      value={c.destino}
                      onChange={(e) => {
                        const destino = e.target.value as DestinoImportado;
                        setImp({ ...imp, capitulos: imp.capitulos.map((x, j) => (j === i ? { ...x, destino } : x)) });
                      }}
                    >
                      {DESTINOS.map((d) => (
                        <option key={d.valor} value={d.valor}>
                          {d.rotulo}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ol>
              {imp.preambulo && (
                <p className="text-[13px] text-cinza-700">
                  O texto antes do capítulo 1 (título e identificação) não é importado: o Vistorin monta a identificação
                  com os dados das etapas 1 e 2. Confira se eles estão lá.
                </p>
              )}
              {marcacoes.length > 0 && (
                <p className={cn("flex items-start gap-1.5 text-[13px] font-medium text-amber-900")}>
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  O texto tem marcações para completar ({marcacoes.slice(0, 4).join(", ")}). Complete antes de emitir.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="accent" size="sm" onClick={aplicar}>
                  Aplicar nos capítulos
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setImp(null)}>
                  Cancelar
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Quesitos e respostas (CPC, art. 473, IV; NBR 13752:2024, 5-g). */
export function EditorQuesitos({ quesitos, onChange }: { quesitos: Quesito[]; onChange: (q: Quesito[]) => void }) {
  function atualizar(id: string, dados: Partial<Quesito>) {
    onChange(quesitos.map((q) => (q.id === id ? { ...q, ...dados } : q)));
  }
  return (
    <div className="space-y-4">
      {quesitos.length === 0 && (
        <p className="text-[14px] text-cinza-700">Sem quesitos. Na perícia judicial, transcreva cada quesito deferido e responda.</p>
      )}
      {quesitos.map((q, i) => (
        <div key={q.id} className="space-y-3 border border-fio bg-white p-3 rounded-md">
          <div className="flex items-center gap-2">
            <span className="font-display text-[13px] font-semibold text-aco-900">Quesito {i + 1}</span>
            <Input
              aria-label={`Quem formulou o quesito ${i + 1}`}
              className="vt-compacto h-9 max-w-[220px]"
              list="partes-quesito"
              value={q.parte}
              placeholder="Quem formulou (Juízo, Autor…)"
              onChange={(e) => atualizar(q.id, { parte: e.target.value })}
            />
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto text-cinza-600 hover:bg-estado-erro/10 hover:text-estado-erro"
              aria-label={`Excluir quesito ${i + 1}`}
              onClick={() => onChange(quesitos.filter((x) => x.id !== q.id))}
            >
              <Trash2 />
            </Button>
          </div>
          <AutoTextarea
            aria-label={`Texto do quesito ${i + 1}`}
            value={q.quesito}
            placeholder="Transcreva o quesito."
            onChange={(e) => atualizar(q.id, { quesito: e.target.value })}
          />
          <AutoTextarea
            aria-label={`Resposta ao quesito ${i + 1}`}
            value={q.resposta}
            placeholder="Resposta fundamentada. Se não for possível responder, explique o motivo."
            onChange={(e) => atualizar(q.id, { resposta: e.target.value })}
            className={cn(q.quesito.trim() && !q.resposta.trim() && "border-amber-400")}
          />
        </div>
      ))}
      <datalist id="partes-quesito">
        <option value="Juízo" />
        <option value="Autor" />
        <option value="Réu" />
        <option value="Solicitante" />
      </datalist>
      <Button variant="outline" size="sm" onClick={() => onChange([...quesitos, { id: novoId("q"), parte: "", quesito: "", resposta: "" }])}>
        <Plus />
        Adicionar quesito
      </Button>
    </div>
  );
}
