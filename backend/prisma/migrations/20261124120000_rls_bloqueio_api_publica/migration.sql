-- Segurança: fecha as tabelas para a API pública do Supabase (PostgREST).
--
-- O app só acessa o banco pelo Prisma, conectado como "postgres" (dono das
-- tabelas, com BYPASSRLS), e o Storage pela chave secreta. Os papéis "anon" e
-- "authenticated" — os da API pública — não são usados, mas tinham permissão
-- total em todas as tabelas (padrão do Supabase). Alerta do Security Advisor:
-- rls_disabled_in_public, 11/2026.
--
-- 1) RLS ligado e SEM políticas: anon/authenticated não veem nenhuma linha.
ALTER TABLE "Usuario" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Laudo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PostBlog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PerguntaSuporte" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- 2) E sem permissão alguma, por garantia (defesa em dobro).
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;

-- 3) Tabelas criadas daqui em diante pelas migrações já nascem fechadas.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
