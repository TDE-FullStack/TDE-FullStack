# Status operacional

## Estado atual

TDE1 aprovado: autenticação JWT, CRUD de usuários, cursos e disciplinas, contratos HTTP padronizados e 43 testes automatizados verdes. As consultas de cursos e disciplinas são públicas; operações de escrita permanecem protegidas.

## Pendências abertas

- Adotar Flask-Migrate/Alembic no TDE2 antes de alterar o schema.
- Executar integração contra PostgreSQL e adicionar testes de contrato quando os domínios de questões e avaliações forem implementados.

## Riscos conhecidos

O ambiente automatizado usa SQLite em memória; diferenças de constraints e transações do PostgreSQL ainda precisam de validação. `run.py` não cria schema: produção deve aplicar migrações previamente.

## Dependências fixadas

Flask 3.1.3, SQLAlchemy 2.0.53, Flask-SQLAlchemy 3.1.1, Flask-JWT-Extended 4.7.4, python-dotenv 1.2.2, psycopg2-binary 2.9.13 e pytest 9.1.1.

## Últimos testes

- `python -m pytest tests/test_courses.py tests/test_disciplines.py -v` — 18 passed, 0 failed.
- `python -m pytest -v` — 43 passed, 0 failed.
- Domínios disponíveis: `tests/test_auth.py`, `tests/test_users.py`, `tests/test_courses.py` e `tests/test_disciplines.py`.

## Alterações deste ciclo

Dependências fixadas, fixtures de autenticação compartilhadas, contratos concentrados em `Arquitetura.md`, feedbacks identificados como históricos e inicialização de produção sem `debug=True` ou `db.create_all()`.

## Próximo passo

Implementar migrações e, no TDE2, trabalhar cada novo domínio verticalmente (rota, serviço, modelo e testes), validando paginação e consultas sem N+1.
