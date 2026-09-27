-- DDL do Banco de Dados TDE 1

-- Tabela de Usuários
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    nome VARCHAR(255) NOT NULL,
    tipo VARCHAR(50) CHECK (tipo IN ('admin', 'autor')) NOT NULL,
    senha VARCHAR(255) NOT NULL
);

-- Tabela de Cursos
CREATE TABLE cursos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    formato_aula VARCHAR(50) CHECK (formato_aula IN ('presencial', 'EAD', 'semi-presencial')) NOT NULL
);

-- Tabela de Disciplinas
CREATE TABLE disciplinas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    carga_horaria INTEGER NOT NULL,
    turno VARCHAR(50) CHECK (turno IN ('Vespertino', 'Noturno')) NOT NULL,
    curso_id INTEGER REFERENCES cursos(id) ON DELETE CASCADE
);

-- Tabela associativa usuario_curso
CREATE TABLE usuario_curso (
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    curso_id INTEGER REFERENCES cursos(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, curso_id)
);

-- Tabela associativa usuario_disciplina
CREATE TABLE usuario_disciplina (
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    disciplina_id INTEGER REFERENCES disciplinas(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, disciplina_id)
);

-- INSERTs Iniciais
-- 1 admin, 1 autor
INSERT INTO usuarios (email, nome, tipo, senha) VALUES 
('admin@email.com', 'Administrador', 'admin', 'pbkdf2:sha256:260000$xxxxxx'),
('autor@email.com', 'Autor de Teste', 'autor', 'pbkdf2:sha256:260000$yyyyyy');

-- 2 cursos
INSERT INTO cursos (nome, descricao, formato_aula) VALUES 
('Engenharia de Software', 'Curso de graduação em Engenharia de Software', 'presencial'),
('Sistemas de Informação', 'Curso de graduação em Sistemas de Informação', 'EAD');

-- 3 disciplinas
INSERT INTO disciplinas (nome, descricao, carga_horaria, turno, curso_id) VALUES 
('Programação Web', 'Desenvolvimento de aplicações web', 80, 'Noturno', 1),
('Banco de Dados', 'Teoria e prática de banco de dados', 60, 'Vespertino', 1),
('Estrutura de Dados', 'Algoritmos e estruturas de dados', 80, 'Noturno', 2);
