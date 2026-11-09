-- Entrega de Imóvel dividida em Vistoria de Locação e Entrega e Recebimento de Obra.
-- ENTREGA_IMOVEL fica para os laudos já criados.
ALTER TYPE "TipoLaudo" ADD VALUE 'VISTORIA_LOCACAO';
ALTER TYPE "TipoLaudo" ADD VALUE 'ENTREGA_OBRA';
