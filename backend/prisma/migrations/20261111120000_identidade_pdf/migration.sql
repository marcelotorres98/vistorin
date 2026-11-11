-- Identidade do PDF (plano Profissional+): cor da marca e contatos no
-- cabeçalho e no rodapé do laudo. Todos opcionais: quem não preenche continua
-- com o PDF como sempre.
ALTER TABLE "Usuario" ADD COLUMN "corMarca" TEXT;
ALTER TABLE "Usuario" ADD COLUMN "contatoTelefone" TEXT;
ALTER TABLE "Usuario" ADD COLUMN "contatoEmail" TEXT;
ALTER TABLE "Usuario" ADD COLUMN "contatoSite" TEXT;
ALTER TABLE "Usuario" ADD COLUMN "contatoEndereco" TEXT;
