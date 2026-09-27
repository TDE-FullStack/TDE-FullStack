-- =============================================================
-- TDE 1 - Gestão de Avaliações
-- Script de criação do banco (DDL) + dados de exemplo (DML)
-- Banco alvo: PostgreSQL
-- =============================================================

-- -------------------------------------------------------------
-- DDL - Criação das tabelas
-- -------------------------------------------------------------

DROP TABLE IF EXISTS usuario_disciplina CASCADE;
DROP TABLE IF EXISTS usuario_curso CASCADE;
DROP TABLE IF EXISTS disciplinas CASCADE;
DROP TABLE IF EXISTS cursos CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;

-- Tabela de Usuários
CREATE TABLE usuarios (
    id     SERIAL PRIMARY KEY,
    email  VARCHAR(255) UNIQUE NOT NULL,
    nome   VARCHAR(255) NOT NULL,
    tipo   VARCHAR(50) NOT NULL CHECK (tipo IN ('admin', 'autor')),
    senha  VARCHAR(255) NOT NULL
);

-- Tabela de Cursos
CREATE TABLE cursos (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(255) NOT NULL,
    descricao     TEXT,
    formato_aula  VARCHAR(50) NOT NULL CHECK (formato_aula IN ('presencial', 'EAD', 'semi-presencial'))
);

-- Tabela de Disciplinas
CREATE TABLE disciplinas (
    id             SERIAL PRIMARY KEY,
    nome           VARCHAR(255) NOT NULL,
    descricao      TEXT,
    carga_horaria  INTEGER NOT NULL,
    turno          VARCHAR(50) NOT NULL CHECK (turno IN ('Vespertino', 'Noturno')),
    curso_id       INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE
);

-- Tabela associativa Usuário <-> Curso (N:N)
CREATE TABLE usuario_curso (
    usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    curso_id    INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, curso_id)
);

-- Tabela associativa Usuário <-> Disciplina (N:N)
CREATE TABLE usuario_disciplina (
    usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    disciplina_id  INTEGER NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, disciplina_id)
);

-- -------------------------------------------------------------
-- DML - Dados de exemplo
-- -------------------------------------------------------------

-- 1 admin + 2 autores (senhas hasheadas com Werkzeug/scrypt)
INSERT INTO usuarios (email, nome, tipo, senha) VALUES
('admin@email.com',  'Administrador',  'admin', 'scrypt:32768:8:1$gyJE02zMMC76xFSo$91b023b98cf74cb9419b8382bd3e482d968951977d699f18e119728dcd78068dfd4f63dcc713f1c7a14981f0eff41921a1a15b4e7b448217c94c2e32ab93fb4c'),
('autor1@email.com', 'Autor Um',       'autor', 'scrypt:32768:8:1$JiO5QAgl3CscvY2T$11032bb6f5058cf09f6b4da157de92501b9d6cf3733aa3525ee57de95169d944a612c747ca7666e7d8c1e4d33d3900bdf563e3629535ff824c74128318e8fc25'),
('autor2@email.com', 'Autor Dois',     'autor', 'scrypt:32768:8:1$qoikPwsGdAMsHXp1$31e564e861793fdc68f9d6624c80a01ae7c8b7b434f956f282ae4580db4ed5ad2b433524871383000577ec872920852e0c6bfd1587a189dc2153264d75852f2a');

-- 3 cursos
INSERT INTO cursos (nome, descricao, formato_aula) VALUES
('Engenharia de Software',        'Curso de graduação em Engenharia de Software',        'presencial'),
('Sistemas de Informação',        'Curso de graduação em Sistemas de Informação',        'EAD'),
('Ciência da Computação',         'Curso de graduação em Ciência da Computação',         'semi-presencial');

-- 5 disciplinas
INSERT INTO disciplinas (nome, descricao, carga_horaria, turno, curso_id) VALUES
('Programação Web',     'Desenvolvimento de aplicações web',            80, 'Noturno',    1),
('Banco de Dados',      'Teoria e prática de banco de dados',           60, 'Vespertino', 1),
('Estrutura de Dados',  'Algoritmos e estruturas de dados',             80, 'Noturno',    2),
('Engenharia de Requisitos', 'Levantamento e modelagem de requisitos',  60, 'Vespertino', 2),
('Inteligência Artificial',  'Fundamentos de IA e aprendizado de máquina', 80, 'Noturno', 3);

-- Vínculos de exemplo (N:N)
INSERT INTO usuario_curso (usuario_id, curso_id) VALUES
(2, 1),
(2, 2),
(3, 1),
(3, 3);

INSERT INTO usuario_disciplina (usuario_id, disciplina_id) VALUES
(2, 1),
(2, 2),
(3, 3),
(3, 4),
(3, 5);