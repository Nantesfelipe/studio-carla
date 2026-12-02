SET client_encoding = 'UTF8';

CREATE EXTENSION IF NOT EXISTS unaccent;
-- Quem acessa o sistema
CREATE TABLE usuarios (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  senha_hash  TEXT NOT NULL,
  papel       TEXT NOT NULL DEFAULT 'admin'
              CHECK (papel IN ('admin', 'atendente')),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE clientes (
  id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome                    TEXT NOT NULL,
  telefone                TEXT NOT NULL UNIQUE,
  data_nascimento         DATE,
  alergias_obs            TEXT,
  observacoes             TEXT,
  origem                  TEXT NOT NULL DEFAULT 'manual'
                          CHECK (origem IN ('manual', 'autocadastro')),
  status                  TEXT NOT NULL DEFAULT 'ativa'
                          CHECK (status IN ('ativa', 'inativa', 'pendente')),
  criado_em               TIMESTAMPTZ NOT NULL DEFAULT now(),
  consentimento_whatsapp  BOOLEAN NOT NULL DEFAULT TRUE,
  consentimento_em        TIMESTAMPTZ
);

-- Catálogo de serviços (configurado pela admin)
CREATE TABLE categorias_servico (
  id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome   TEXT NOT NULL,
  ordem  INTEGER NOT NULL DEFAULT 0,
  ativa  BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX uq_categorias_nome ON categorias_servico (lower(nome));

CREATE TABLE servicos (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  categoria_id  BIGINT NOT NULL REFERENCES categorias_servico(id),
  nome          TEXT NOT NULL,
  descricao     TEXT,
  preco         NUMERIC(10,2) CHECK (preco >= 0),          -- vazio até a admin definir
  duracao_min   INTEGER CHECK (duracao_min > 0),           -- vazio até a admin definir
  eh_adicional  BOOLEAN NOT NULL DEFAULT false,
  ordem         INTEGER NOT NULL DEFAULT 0,
  ativo         BOOLEAN NOT NULL DEFAULT true,
  -- calculada pelo próprio banco: só é verdadeira com preço E duração preenchidos
  configurado   BOOLEAN GENERATED ALWAYS AS
                (preco IS NOT NULL AND duracao_min IS NOT NULL) STORED
);
CREATE UNIQUE INDEX uq_servicos_nome ON servicos (lower(nome));

-- Pacotes mensais (criados pela admin)
CREATE TABLE pacotes (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome           TEXT NOT NULL,
  descricao      TEXT,
  preco          NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
  validade_dias  INTEGER NOT NULL DEFAULT 30 CHECK (validade_dias > 0),
  ativo          BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX uq_pacotes_nome ON pacotes (lower(nome));

CREATE TABLE pacote_itens (
  pacote_id   BIGINT NOT NULL REFERENCES pacotes(id) ON DELETE CASCADE,
  servico_id  BIGINT NOT NULL REFERENCES servicos(id),
  quantidade  INTEGER NOT NULL CHECK (quantidade > 0),
  brinde      BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (pacote_id, servico_id)
);

CREATE TABLE cliente_pacotes (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cliente_id    BIGINT NOT NULL REFERENCES clientes(id),
  pacote_id     BIGINT NOT NULL REFERENCES pacotes(id),
  comprado_em   DATE NOT NULL DEFAULT CURRENT_DATE,
  valido_ate    DATE NOT NULL,
  valor_pago    NUMERIC(10,2) NOT NULL CHECK (valor_pago >= 0),
  status        TEXT NOT NULL DEFAULT 'ativo'
                CHECK (status IN ('ativo', 'concluido', 'expirado', 'cancelado')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (valido_ate >= comprado_em)
);

CREATE TABLE cliente_pacote_saldos (
  cliente_pacote_id  BIGINT NOT NULL REFERENCES cliente_pacotes(id) ON DELETE CASCADE,
  servico_id         BIGINT NOT NULL REFERENCES servicos(id),
  quantidade_total   INTEGER NOT NULL CHECK (quantidade_total > 0),
  quantidade_usada   INTEGER NOT NULL DEFAULT 0,
  brinde             BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (cliente_pacote_id, servico_id),
  CHECK (quantidade_usada BETWEEN 0 AND quantidade_total)
);

-- Agenda
CREATE TABLE agendamentos (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cliente_id     BIGINT NOT NULL REFERENCES clientes(id),
  inicio         TIMESTAMPTZ NOT NULL,
  fim            TIMESTAMPTZ NOT NULL,
  status         TEXT NOT NULL DEFAULT 'agendado'
                 CHECK (status IN ('agendado','confirmado','concluido','cancelado','faltou')),
  valor_cobrado  NUMERIC(10,2),
  observacoes    TEXT,
  origem         TEXT NOT NULL DEFAULT 'profissional'
                 CHECK (origem IN ('profissional', 'cliente')),
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fim > inicio),
  EXCLUDE USING gist (tstzrange(inicio, fim) WITH &&)
          WHERE (status <> 'cancelado')
);

CREATE TABLE agendamento_servicos (
  agendamento_id        BIGINT NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  servico_id            BIGINT NOT NULL REFERENCES servicos(id),
  preco_aplicado        NUMERIC(10,2) NOT NULL CHECK (preco_aplicado >= 0),
  duracao_aplicada_min  INTEGER NOT NULL CHECK (duracao_aplicada_min > 0),
  cliente_pacote_id     BIGINT REFERENCES cliente_pacotes(id),
  PRIMARY KEY (agendamento_id, servico_id)
);

-- Retornos previstos das clientes
CREATE TABLE retornos (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cliente_id      BIGINT NOT NULL REFERENCES clientes(id),
  data_retorno    DATE NOT NULL,
  observacao      TEXT,
  status          TEXT NOT NULL DEFAULT 'pendente'
                  CHECK (status IN ('pendente', 'agendado', 'realizado', 'cancelado')),
  agendamento_id  BIGINT REFERENCES agendamentos(id) ON DELETE SET NULL,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bloqueios (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inicio            TIMESTAMPTZ NOT NULL,
  fim               TIMESTAMPTZ NOT NULL,
  dia_inteiro       BOOLEAN NOT NULL DEFAULT false,
  motivo            TEXT NOT NULL,
  recorrente_anual  BOOLEAN NOT NULL DEFAULT false,
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fim > inicio)
);

CREATE TABLE lembretes (
  id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  agendamento_id          BIGINT NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  enviar_em               TIMESTAMPTZ NOT NULL,
  canal                   TEXT NOT NULL DEFAULT 'whatsapp',
  status                  TEXT NOT NULL DEFAULT 'pendente'
                          CHECK (status IN ('pendente','processando','enviado','entregue',
                                            'lido','falhou','cancelado','ignorado')),
  motivo_ignorado         TEXT,
  horario_alterado        BOOLEAN NOT NULL DEFAULT FALSE,
  mensagem_personalizada  TEXT,
  tentativas              INTEGER NOT NULL DEFAULT 0,
  erro                    TEXT,
  provider_message_id     TEXT,
  reservado_em            TIMESTAMPTZ,
  enviado_em              TIMESTAMPTZ,
  entregue_em             TIMESTAMPTZ,
  lido_em                 TIMESTAMPTZ,
  criado_em               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_lembretes_agendamento ON lembretes (agendamento_id);
CREATE UNIQUE INDEX uq_lembretes_provider
  ON lembretes (provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX idx_lembretes_pendentes ON lembretes (enviar_em) WHERE status = 'pendente';

CREATE TABLE configuracoes (
  id                                    SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  fuso_horario                          TEXT NOT NULL DEFAULT 'America/Campo_Grande',
  autoagendamento_ativo                 BOOLEAN NOT NULL DEFAULT false,
  exigir_aprovacao                      BOOLEAN NOT NULL DEFAULT true,
  lembrete_ativo                        BOOLEAN NOT NULL DEFAULT TRUE,
  lembrete_antecedencia_horas           INTEGER NOT NULL DEFAULT 24
                                        CHECK (lembrete_antecedencia_horas BETWEEN 1 AND 168),
  lembrete_antecedencia_curta_minutos   INTEGER NOT NULL DEFAULT 60
                                        CHECK (lembrete_antecedencia_curta_minutos BETWEEN 5 AND 720),
  lembrete_antecedencia_minima_minutos  INTEGER NOT NULL DEFAULT 30
                                        CHECK (lembrete_antecedencia_minima_minutos BETWEEN 0 AND 720),
  lembrete_janela_inicio                TIME NOT NULL DEFAULT '06:30',
  lembrete_janela_fim                   TIME NOT NULL DEFAULT '20:00',
  lembrete_padrao_revisado              BOOLEAN NOT NULL DEFAULT FALSE,
  lembrete_mensagem_modelo              TEXT NOT NULL DEFAULT
    '{{saudacao}}, {{nome}}! Passando para lembrar do seu horário agendado para {{dia}}, às {{hora}} ({{servico}}). Você confirma? Responda SIM para confirmar ou me avise se precisar remarcar.',
  CONSTRAINT ck_lembrete_janela CHECK (lembrete_janela_inicio < lembrete_janela_fim)
);
INSERT INTO configuracoes DEFAULT VALUES;

-- Índices
CREATE INDEX idx_servicos_categoria      ON servicos (categoria_id);
CREATE INDEX idx_agendamentos_inicio     ON agendamentos (inicio);
CREATE INDEX idx_agendamentos_cliente    ON agendamentos (cliente_id);
CREATE INDEX idx_cliente_pacotes_cliente ON cliente_pacotes (cliente_id, status);
CREATE INDEX idx_retornos_status_data    ON retornos (status, data_retorno);
CREATE INDEX idx_retornos_cliente        ON retornos (cliente_id);
CREATE INDEX idx_lembretes_status_envio  ON lembretes (status, enviar_em);