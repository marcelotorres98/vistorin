import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Toda tabela criada nas migrações precisa de RLS ligado — senão a API pública
 * do Supabase (papéis anon/authenticated) a enxerga. O app usa só o Prisma
 * (papel postgres, que ignora RLS), então ligar RLS sem política não afeta nada.
 * Ao criar uma tabela nova, inclua na migração:
 *   ALTER TABLE "NovaTabela" ENABLE ROW LEVEL SECURITY;
 */
const MIGRACOES = join(dirname(fileURLToPath(import.meta.url)), "../../../prisma/migrations");

test("toda tabela das migrações tem RLS ligado", () => {
  assert.ok(existsSync(MIGRACOES), `pasta de migrações não encontrada: ${MIGRACOES}`);
  const sql = readdirSync(MIGRACOES, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(MIGRACOES, d.name, "migration.sql"))
    .filter(existsSync)
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");

  const criadas = new Set([...sql.matchAll(/CREATE TABLE\s+(?:"public"\.)?"([^"]+)"/gi)].map((m) => m[1]));
  const removidas = new Set([...sql.matchAll(/DROP TABLE\s+(?:IF EXISTS\s+)?(?:"public"\.)?"([^"]+)"/gi)].map((m) => m[1]));
  const comRls = new Set(
    [...sql.matchAll(/ALTER TABLE\s+(?:"public"\.)?"([^"]+)"\s+ENABLE ROW LEVEL SECURITY/gi)].map((m) => m[1]),
  );

  assert.ok(criadas.size > 0, "nenhuma tabela encontrada nas migrações");
  const semRls = [...criadas].filter((t) => !removidas.has(t) && !comRls.has(t));
  assert.deepEqual(semRls, [], `tabelas sem RLS: ${semRls.join(", ")}`);
  assert.ok(comRls.has("_prisma_migrations"));
});
