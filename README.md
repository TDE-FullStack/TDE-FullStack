# TDE - FullStack

Este projeto é uma aplicação backend em Python/Flask para gerenciamento de cursos, disciplinas e usuários, desenvolvido como parte do Trabalho de Desenvolvimento de Engenharia (TDE) do curso de Engenharia da Computação.

## Funcionalidades
- Autenticação JWT
- CRUD de Usuários (apenas Admin)
- CRUD de Cursos (apenas Admin)
- CRUD de Disciplinas (apenas Admin)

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
