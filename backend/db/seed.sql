SET client_encoding = 'UTF8';

INSERT INTO categorias_servico (nome, ordem) VALUES
  ('Tradicionais', 1),
  ('Esmaltação em gel e adicionais', 2),
  ('Cuidados com os pés e remoção', 3);

-- Só nomes: preço e duração ficam vazios até a admin configurar
INSERT INTO servicos (categoria_id, nome, eh_adicional, ordem)
SELECT c.id, v.nome, v.eh_adicional, v.ordem
FROM (VALUES
  ('Tradicionais', 'Manicure e pedicure', false, 1),
  ('Tradicionais', 'Manicure', false, 2),
  ('Tradicionais', 'Pedicure', false, 3),
  ('Tradicionais', 'Manicure e pedicure infantil (sem cutilagem)', false, 4),
  ('Tradicionais', 'Pedicure com retorno de 15 a 20 dias', false, 5),
  ('Tradicionais', 'Manicure toda semana', false, 6),

  ('Esmaltação em gel e adicionais', 'Esmaltação em gel (mãos e pés)', false, 1),
  ('Esmaltação em gel e adicionais', 'Esmaltação em gel (mãos)', false, 2),
  ('Esmaltação em gel e adicionais', 'Esmaltação em gel (pés)', false, 3),
  ('Esmaltação em gel e adicionais', 'Esmaltação com efeitos', true, 4),
  ('Esmaltação em gel e adicionais', 'Esmaltação com nail art simples', true, 5),

  ('Cuidados com os pés e remoção', 'Plástica dos pés', false, 1),
  ('Cuidados com os pés e remoção', 'Plástica dos pés (2ª sessão)', false, 2),
  ('Cuidados com os pés e remoção', 'Lixamento dos pés com lixa elétrica', false, 3),
  ('Cuidados com os pés e remoção', 'Remoção + blindagem', false, 4),
  ('Cuidados com os pés e remoção', 'Remoção de esmaltação em gel de outra profissional', false, 5),
  ('Cuidados com os pés e remoção', 'Remoção de alongamento', false, 6)
) AS v(categoria, nome, eh_adicional, ordem)
JOIN categorias_servico c ON c.nome = v.categoria;