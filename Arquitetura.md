# Arquitetura operacional

## Mapa de arquivos por tarefa

| Tarefa | Arquivos a ler primeiro |
|---|---|
| Autenticação e sessão | `app/routes/auth_routes.py`, `app/models/usuario.py`, `tests/test_auth.py` |
| Usuários | `app/routes/user_routes.py`, `app/services/user_service.py`, `app/models/usuario.py`, `tests/test_users.py` |
| Cursos | `app/routes/course_routes.py`, `app/services/course_service.py`, `app/models/curso.py`, `tests/test_courses.py` |
| Disciplinas | `app/routes/discipline_routes.py`, `app/services/discipline_service.py`, `app/models/disciplina.py`, `tests/test_disciplines.py` |
| Banco de dados | `app/__init__.py`, `app/models/`, `tests/test_db_session.py` |
| Contratos HTTP | esta seção, rota afetada e teste do endpoint |

## Stack
- **Backend:** Flask com Application Factory e Blueprints.
- **Persistência:** Flask-SQLAlchemy usando SQLAlchemy 2.0; PostgreSQL em produção e SQLite nos testes.
- **Autenticação:** Flask-JWT-Extended e Werkzeug para hash seguro de senhas (bcrypt/scrypt conforme o algoritmo configurado).
- **Testes:** Pytest.

## Estrutura de diretórios
- `app/models/`: entidades e relacionamentos SQLAlchemy.
- `app/routes/`: endpoints HTTP organizados em Blueprints.
- `app/services/`: regras de negócio, validações e operações de persistência.
- `app/utils.py`: decoradores e utilitários, incluindo `@admin_required` e paginação.
- `app/errors.py`: handlers globais de erros em JSON.
- `tests/`: fixtures e testes automatizados.
- `run.py`: ponto de entrada da aplicação.

## Dicionário de dados e relacionamentos
- `usuarios`: identidade, email, nome, tipo (`admin` ou `autor`) e senha protegida por hash.
- `cursos`: catálogo de cursos.
- `disciplinas`: disciplinas pertencentes a um curso por `curso_id`; a exclusão do curso é bloqueada quando há disciplinas vinculadas.
- `usuario_curso` e `usuario_disciplina`: tabelas associativas para os relacionamentos N:N entre usuários, cursos e disciplinas.

## Fluxo MVC
1. **Routes** recebem a requisição, validam o formato do payload, aplicam autenticação/autorização e definem o status HTTP.
2. **Services** concentram regras de negócio, validações de domínio e transações com o banco.
3. **Models** representam tabelas, chaves estrangeiras e relacionamentos persistidos.

## Segurança
- JWT protege as operações autenticadas e transporta a identidade do usuário.
- Senhas nunca são armazenadas em texto puro; são persistidas com hash usando o mecanismo seguro configurado (bcrypt/scrypt via Werkzeug).
- `@admin_required` restringe operações administrativas a usuários com tipo `admin`.
- A troca de senha exige JWT, identidade do próprio usuário, senha atual correta e uma nova senha diferente.
- Entradas de paginação são convertidas com segurança e limitadas a 100 itens por página.

## Respostas JSON e paginação
- Sucessos usam JSON com status `200` ou `201`; exclusões bem-sucedidas retornam `204 No Content`.
- Erros seguem o contrato `{"error": "mensagem"}` com status `400`, `401`, `403` ou `404`.
- Listagens paginadas retornam `items`, `total`, `page`, `size` e `pages`.
