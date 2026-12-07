-- Script de criação do banco (DDL) + dados de exemplo (DML)
-- Banco alvo: SQLite (arquivo: instance/tde1.sqlite)
--
-- Importante:
--   * Este script NÃO executa DROP TABLE por padrão. Os dados existentes são
--     preservados. Para recriar tudo do zero, descomente o bloco de DROP
--     conscientemente.
--   * Os dados de exemplo são idempotentes (INSERT OR IGNORE com PK fixa).
--   * O usuário administrador é criado apenas pelo seed explícito
--     `python scripts/init_db.py`, com senha temporária hasheada via Werkzeug.
--     Por isso o admin não é inserido aqui nem na subida do app.
--   * Uso recomendado: `python scripts/init_db.py` (cria schema + demo).
--     Este arquivo serve como referência/manual para inspeção do schema.

PRAGMA foreign_keys = ON;

-- ATENÇÃO: apaga TODAS as tabelas. Execute apenas se for intencional.
-- DROP TABLE IF EXISTS usuario_disciplina;
-- DROP TABLE IF EXISTS usuario_curso;
-- DROP TABLE IF EXISTS disciplinas;
-- DROP TABLE IF EXISTS cursos;
-- DROP TABLE IF EXISTS usuarios;

CREATE TABLE IF NOT EXISTS usuarios (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    email  VARCHAR(255) UNIQUE NOT NULL,
    nome   VARCHAR(255) NOT NULL,
    tipo   VARCHAR(50) NOT NULL CHECK (tipo IN ('admin', 'autor')),
    senha  VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS cursos (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nome          VARCHAR(255) NOT NULL,
    descricao     TEXT,
    formato_aula  VARCHAR(50) NOT NULL CHECK (formato_aula IN ('presencial', 'EAD', 'semi-presencial'))
);

CREATE TABLE IF NOT EXISTS disciplinas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nome           VARCHAR(255) NOT NULL,
    descricao      TEXT,
    carga_horaria  INTEGER NOT NULL,
    turno          VARCHAR(50) NOT NULL CHECK (turno IN ('Vespertino', 'Noturno')),
    curso_id       INTEGER NOT NULL REFERENCES cursos(id)
);

CREATE TABLE IF NOT EXISTS usuario_curso (
    usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    curso_id    INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, curso_id)
);

CREATE TABLE IF NOT EXISTS usuario_disciplina (
    usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    disciplina_id  INTEGER NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, disciplina_id)
);

CREATE TABLE IF NOT EXISTS questoes (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo           VARCHAR(20) NOT NULL CHECK (tipo IN ('aberta', 'multipla_escolha')),
    dificuldade    VARCHAR(20) NOT NULL CHECK (dificuldade IN ('facil', 'media', 'dificil')),
    descricao      TEXT NOT NULL,
    disciplina_id  INTEGER NOT NULL REFERENCES disciplinas(id),
    autor_id       INTEGER NOT NULL REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS opcoes_questao (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    questao_id  INTEGER NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
    texto       TEXT NOT NULL,
    correta     BOOLEAN NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS templates_avaliacao (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nome          VARCHAR(255) NOT NULL,
    nome_arquivo  VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS avaliacoes (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    curso_id              INTEGER NOT NULL REFERENCES cursos(id),
    disciplina_id         INTEGER NOT NULL REFERENCES disciplinas(id),
    autor_id              INTEGER NOT NULL REFERENCES usuarios(id),
    semestre              VARCHAR(20) NOT NULL,
    data_avaliacao        DATE NOT NULL,
    data_elaboracao       DATE NOT NULL,
    tipo                  VARCHAR(50) NOT NULL CHECK (tipo IN (
        'AV1', 'AV1-SEGUNDA-CHAMADA', 'AV1-ADAPTADA', 'AV1-ADAPTADA-SEGUNDA-CHAMADA',
        'AV2', 'AV2-SEGUNDA-CHAMADA', 'AV2-ADAPTADA', 'AV2-ADAPTADA-SEGUNDA-CHAMADA',
        'FINAL', 'FINAL-SEGUNDA-CHAMADA', 'FINAL-ADAPTADA', 'FINAL-ADAPTADA-SEGUNDA-CHAMADA'
    )),
    valor                 FLOAT NOT NULL,
    qtd_multipla_escolha  INTEGER NOT NULL,
    qtd_abertas           INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS avaliacao_questoes (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    avaliacao_id   INTEGER NOT NULL REFERENCES avaliacoes(id) ON DELETE CASCADE,
    questao_id     INTEGER NOT NULL REFERENCES questoes(id),
    valor_questao  FLOAT NOT NULL
);

-- Dados de exemplo (idempotentes)

-- 2 autores de demonstração (senhas hasheadas com Werkzeug/scrypt).
INSERT OR IGNORE INTO usuarios (id, email, nome, tipo, senha) VALUES
(2, 'autor1@email.com', 'Autor Um',   'autor', 'scrypt:32768:8:1$JiO5QAgl3CscvY2T$11032bb6f5058cf09f6b4da157de92501b9d6cf3733aa3525ee57de95169d944a612c747ca7666e7d8c1e4d33d3900bdf563e3629535ff824c74128318e8fc25'),
(3, 'autor2@email.com', 'Autor Dois', 'autor', 'scrypt:32768:8:1$qoikPwsGdAMsHXp1$31e564e861793fdc68f9d6624c80a01ae7c8b7b434f956f282ae4580db4ed5ad2b433524871383000577ec872920852e0c6bfd1587a189dc2153264d75852f2a');

-- 3 cursos
INSERT OR IGNORE INTO cursos (id, nome, descricao, formato_aula) VALUES
(1, 'Engenharia de Software', 'Curso de graduação em Engenharia de Software', 'presencial'),
(2, 'Sistemas de Informação', 'Curso de graduação em Sistemas de Informação', 'EAD'),
(3, 'Ciência da Computação',  'Curso de graduação em Ciência da Computação',  'semi-presencial');

-- 5 disciplinas
INSERT OR IGNORE INTO disciplinas (id, nome, descricao, carga_horaria, turno, curso_id) VALUES
(1, 'Programação Web',         'Desenvolvimento de aplicações web',            80, 'Noturno',    1),
(2, 'Banco de Dados',          'Teoria e prática de banco de dados',           60, 'Vespertino', 1),
(3, 'Estrutura de Dados',      'Algoritmos e estruturas de dados',             80, 'Noturno',    2),
(4, 'Engenharia de Requisitos','Levantamento e modelagem de requisitos',       60, 'Vespertino', 2),
(5, 'Inteligência Artificial', 'Fundamentos de IA e aprendizado de máquina',   80, 'Noturno',    3);

-- Vínculos de exemplo (N:N)
INSERT OR IGNORE INTO usuario_curso (usuario_id, curso_id) VALUES
(2, 1),
(2, 2),
(3, 1),
(3, 3);

INSERT OR IGNORE INTO usuario_disciplina (usuario_id, disciplina_id) VALUES
(2, 1),
(2, 2),
(3, 3),
(3, 4),
(3, 5);

INSERT OR IGNORE INTO templates_avaliacao (id, nome, nome_arquivo) VALUES
(1, 'Template Oficial Institucional', 'template_oficial');