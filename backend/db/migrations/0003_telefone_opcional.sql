-- Cadastro rápido: a cliente pode existir só com o nome.
ALTER TABLE clientes ALTER COLUMN telefone DROP NOT NULL;