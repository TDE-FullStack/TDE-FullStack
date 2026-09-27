# TDE - FullStack

Este projeto é uma aplicação backend em Python/Flask para gerenciamento de cursos, disciplinas e usuários, desenvolvido como parte do Trabalho de Desenvolvimento de Engenharia (TDE) do curso de Engenharia da Computação.

## Funcionalidades
- Autenticação JWT (`POST /api/login`)
- Usuários:
  - `POST /api/users` — criar (apenas Admin)
  - `GET /api/users` — listar com paginação (apenas Admin)
  - `PUT /api/users/<id>` — atualizar os próprios dados
  - `PUT /api/users/<id>/change-password` — alterar a própria senha
  - `POST /api/users/<id>/reset-password` — resetar senha (apenas Admin)
  - `DELETE /api/users/<id>` — remover (apenas Admin)
- Cursos: leitura pública (`GET`); criação/edição/remoção apenas Admin
- Disciplinas: leitura pública (`GET`, inclusive por curso); criação/edição/remoção apenas Admin

## Tecnologias
- Python 3
- Flask
- Flask-SQLAlchemy
- Flask-JWT-Extended
- PostgreSQL

## Como Executar
1. Instale as dependências:
   ```bash
   pip install -r requirements.txt
   ```
2. Configure o banco de dados no arquivo `.env`
3. Execute a aplicação:
   ```bash
   python run.py
   ```

## Plano de evolução

O plano de ação para o TDE2 está em [`PLANO_DE_ACAO_TDE2.md`](PLANO_DE_ACAO_TDE2.md).
Ele define a ordem de execução, critérios de aceite, responsabilidades, testes,
segurança e formato de repasse para que outro desenvolvedor possa continuar o
projeto sem perder o baseline aprovado do TDE1.

## Estrutura do Projeto
```
/
├── app/
│   ├── models/       # Entidades e tabelas SQLAlchemy
│   ├── routes/       # Blueprints do Flask (Endpoints API)
│   ├── services/     # Regras de negócio da aplicação
│   ├── utils.py      # Decoradores e rotinas auxiliares
│   └── __init__.py   # Application Factory
├── tests/            # Testes automatizados Pytest
├── .env / .env.example
├── requirements.txt  # Dependências Python
└── run.py            # Entry point da aplicação Flask
```
