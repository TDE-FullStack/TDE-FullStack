# TDE - FullStack

Este projeto é uma aplicação backend em Python/Flask para gerenciamento de cursos, disciplinas e usuários, desenvolvido como parte do Trabalho de Desenvolvimento de Engenharia (TDE) do curso de Engenharia da Computação.

## Funcionalidades
- Autenticação JWT (`POST /api/login`)
- Usuários:
  - `POST /api/users` — criar (apenas Admin)
  - `GET /api/users` — listar com paginação (apenas Admin)
  - `PUT /api/users/<id>` — atualizar os próprios dados
  - `PUT /api/users/<id>/change-password` — alterar a própria senha
  - `POST /api/users/<id>/reset-password` — resetar senha (apenas Admin; payload `{"nova_senha": "..."}`)
  - `DELETE /api/users/<id>` — remover (apenas Admin)
- Cursos: leitura pública (`GET`); criação/edição/remoção apenas Admin
- Disciplinas: leitura pública (`GET`, inclusive por curso); criação/edição/remoção apenas Admin

## Tecnologias
- Python 3
- Flask
- Flask-SQLAlchemy
- Flask-JWT-Extended
- SQLite (banco local oficial — arquivo `instance/tde1.sqlite`)

## Como Executar
1. Crie o ambiente virtual (opcional, recomendado):
   ```bash
   python -m venv .venv
   .venv\Scripts\activate      # Windows
   source .venv/bin/activate   # Linux/macOS
   ```
2. Instale as dependências:
   ```bash
   pip install -r requirements.txt
   ```
3. Configure as variáveis de ambiente. Copie o `.env.example` para `.env` e ajuste os valores:
   ```
   DB_URL="sqlite:///instance/tde1.sqlite"
   JWT_SECRET="troque-por-uma-chave-secreta"
   AUTO_INIT_DB="true"
   ```
   O banco local oficial é o **SQLite** (arquivo `instance/tde1.sqlite`). Não é necessário
   servidor de banco externo para desenvolvimento ou testes.
   `AUTO_INIT_DB=true` cria tabelas ausentes na subida (conveniência de desenvolvimento).
   Em produção, use `AUTO_INIT_DB=false` e aplique migrações versionadas.
4. (Opcional) Popule o banco com dados iniciais:
   ```bash
   python scripts/init_db.py
   ```
5. Execute a aplicação:
   ```bash
   python run.py
   ```

## Testes
A suíte usa Pytest. Rode os comandos a partir da raiz do projeto:

```bash
python -m pytest -v                       # suíte completa

# por domínio
python -m pytest tests/test_auth.py -v
python -m pytest tests/test_users.py -v
python -m pytest tests/test_courses.py -v
python -m pytest tests/test_disciplines.py -v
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
├── scripts/          # Utilitários (ex.: init_db.py)
├── instance/         # Banco SQLite local (tde1.sqlite)
├── .env / .env.example
├── requirements.txt  # Dependências Python
└── run.py            # Entry point da aplicação Flask
```
