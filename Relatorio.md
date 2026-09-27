# Estado Atual do Projeto: Gestão de Avaliações
*Última atualização: 2026-09-27 (Execução TDE1 + consolidação da Auditoria QA Rodada 4)*

## 1. Resumo da Pilha Tecnológica
- Backend: Flask + SQLAlchemy + JWT
- Banco de Dados: PostgreSQL / SQLite (Testes)

## 2. Status de Entrega TDE1 (Prioridade Máxima - PRAZO HOJE)
- [x] Script SQL de criação do banco com dados de exemplo (`tde1_database_setup.sql` — DDL + DML: 1 admin, 2 autores, 3 cursos, 5 disciplinas).
- [x] Autenticação JWT implementada.
- [x] CRUD de Usuários (paginação com metadados + SQLAlchemy 2.0 `db.session.get`).
- [x] CRUD de Cursos (DELETE corrigido, PUT implementado, paginação com metadados).
- [x] CRUD de Disciplinas (DELETE corrigido, PUT implementado, GET por ID e por Curso implementados, paginação com metadados).

### Qualidade e Testes
- [x] Error handlers globais padronizados em JSON (`app/errors.py`): 404, 400, 403, 405, 500 e erros do Flask-JWT-Extended (Token Ausente, Inválido, Expirado/Revogado, Fresh, Claims -> 401).
- [x] `tests/test_courses.py` preenchido: criação (201), validação de payload (400), permissões admin (403), GET por ID (200/404), PUT (200/400/403), DELETE (200/403), DELETE com disciplina vinculada (400) e paginação com metadados (total, pages, page, size).
- [x] `tests/test_disciplines.py` preenchido: criação (201), validação (400), permissões (403), GET por ID e por Curso (200/404), PUT (200/400/403), DELETE (200/403) e paginação com metadados.
- [x] Suíte completa executada com `python -m pytest -v` (iteração final de validação): **27 testes passando, 0 falhas e 0 erros** (auth, users, courses, disciplines, db_session). Código validado e estável para empacotamento do TDE1.

### Auditoria Final de QA (Jasmine) — Correções Aplicadas
- [x] **JWT secret de teste (Sev. Alta):** `tests/conftest.py` agora usa `JWT_SECRET_KEY` com mais de 32 caracteres, eliminando os warnings do pytest.
- [x] **Restrição de `tipo` (Sev. Alta):** `UserService.create_user` aceita apenas `'admin'` ou `'autor'`; qualquer outro valor retorna 400.
- [x] **Sanidade de entrada (Sev. Alta):** `create_user` valida formato de `email` (contém `@`) e limita `nome`/`email` a 255 caracteres; `discipline_service` limita `nome`/`descricao` a 255 caracteres.
- [x] **Padronização de payload (Sev. Média):** reset de senha usa `nova_senha` (com fallback para `new_password`).
- [x] **Paginação estruturada (Sev. Média):** `GET /api/courses/<id>/disciplines` retorna metadados (`items`, `total`, `page`, `size`, `pages`) em vez de lista crua.
- [x] **Cobertura de testes (Sev. Média):** novos testes para reset de senha (400/404), email duplicado (400), login sem body/campos/credenciais erradas (400/401), edição de perfil com email duplicado (400) e ataque de paginação (`size > 100` e tipos inválidos).
- [x] Suíte executada após auditoria final: **37 testes passando, 0 falhas, 0 erros**.

### Correções Pós-QA (Jasmine)
- [x] **Parsing JSON seguro (Sev. Alta):** `request.get_json(silent=True)` em `auth_routes.py`, `user_routes.py`, `course_routes.py` e `discipline_routes.py`. Quando o corpo é `None`, retorna 400 `{"error": "Corpo da requisição inválido ou ausente"}`.
- [x] **Validação de campos obrigatórios (Sev. Alta):** `UserService.create_user` valida `nome`, `email`, `senha`, `tipo` e rejeita senha `None`/vazia antes de aceder ao dicionário; rota de login valida `email`/`senha` antes do `check_password`.
- [x] **Segurança da paginação (Sev. Alta):** helper `get_pagination_params()` em `app/utils.py` com cast seguro via try/except; `page`/`size` inválidos caem em `page=1`/`size=10` e `size` é limitado a `max_size=100` (proteção anti-DoS).
- [x] **Credenciais inválidas padronizadas (Sev. Média):** `/login` retorna `{"error": "Credenciais inválidas"}` (401) em vez de `{"message": ...}`.
- [x] **DELETE 204 (Sev. Média):** todos os endpoints `DELETE` (`users`, `courses`, `disciplines`) retornam `204 No Content` sem corpo JSON, conforme `.clinerules`; testes atualizados de 200 → 204.
- [x] **`app/models/curso.py` (Sev. Média):** removido `cascade='all, delete-orphan'` do relacionamento `disciplinas` (exclusão já bloqueada no service).
- [x] **Código morto removido (Sev. Média):** `create_user` deixou de duplicar a verificação de admin (`Usuario.query.filter_by`); permissão é responsabilidade do decorador `@admin_required`. Consulta de email migrada para `db.session.execute(select(...))`.
- [x] Suíte executada após correções: **27 testes passando, 0 falhas, 0 erros**.

### Pendências Finais de Regra de Negócio (Corrigidas)
- [x] **Troca de senha do próprio usuário (Sev. Alta):** nova rota `PUT /api/users/<id>/change-password`; `UserService.change_password` valida `senha_atual` contra o hash (`check_password`) antes de aplicar `nova_senha`; senha atual incorreta retorna 400. Testes: sucesso, senha errada (400), campos ausentes (400) e acesso a outro usuário (403).
- [x] **Consistência do DDL / remoção de CASCADE contraditório (Sev. Alta):** removido `ON DELETE CASCADE` da FK `curso_id` em `disciplinas`, refletindo no banco a proteção já existente na API; `CASCADE` mantido apenas nas associativas N:N (`usuario_curso`, `usuario_disciplina`).
- [x] **Tipos de teste alinhados ao domínio (Sev. Alta):** todas as criações de usuário com tipo `'user'` nos arquivos de `tests/` alteradas para `'autor'`.
- [x] Suíte executada após as correções finais: **41 testes passando, 0 falhas, 0 erros**.

### Achados Abertos de QA — Resolvidos (Rodada 4)
- [x] **Leitura pública (Sev. Baixa):** removido `@jwt_required()` de `GET /api/courses`, `GET /api/courses/<id>`, `GET /api/disciplines`, `GET /api/disciplines/<id>` e `GET /api/courses/<id>/disciplines`, alinhando ao escopo "acessível a todos". Testes `test_list_courses_requires_jwt` / `test_list_disciplines_requires_jwt` substituídos por `test_list_courses_is_public` / `test_list_disciplines_is_public`.
- [x] **Cobertura de GET por usuário comum (Sev. Baixa):** adicionados `test_get_course_by_id_regular_user` e `test_get_discipline_by_id_regular_user`.
- [x] **Senha nova igual à atual (Sev. Baixa):** `UserService.change_password` rejeita `nova_senha == senha_atual` (400); teste `test_change_password_same_as_current` adicionado.
- [x] Suíte executada após a Rodada 4: **43 testes passando, 0 falhas, 0 erros**.

### Consolidação QA — Rodada 4 (Jasmine)
- [x] **Regressão funcional:** confirmados os fluxos de autenticação, usuários, cursos e disciplinas, incluindo sucesso, validação de payload, permissões, inexistência de recursos, integridade referencial e paginação.
- [x] **Casos de borda:** cobertos corpo JSON ausente/inválido, tipos inválidos no login e na paginação, limites de tamanho, email duplicado, senha repetida e tentativa de alteração por terceiro.
- [x] **Contrato HTTP:** confirmados status 200/201/204 e erros 400/401/403/404, com payload de erro padronizado e respostas 204 sem corpo.
- [x] **Resultado:** nenhuma regressão identificada na revisão documental dos 43 testes automatizados; TDE1 permanece aprovado para entrega.

### Encerramento do próximo ciclo de QA e preparação do TDE2
- [x] Pendências recomendadas para o próximo ciclo (listagem pública vs JWT, validações menores e cobertura de testes) resolvidas e revalidadas.
- [x] `Arquitetura.md` gerado na raiz com stack, estrutura, relacionamentos, fluxo, segurança e contrato de respostas.

### Auditoria de QA (Jasmine) — Rodada 3 (Revisão Independente)
- [x] **Validação de `email` no login (Sev. Alta):** `/login` valida que `email` e `senha` são strings não vazias antes de consultar o banco, evitando erro 500 com payloads como `{"email": 123, "senha": []}` ou listas/dicts.
- [x] **Limite de `nome` no PUT de disciplina (Sev. Média):** `DisciplineService.update` valida `len(nome) <= 255`, alinhando a edição à regra já aplicada na criação.
- [x] **Revisão de consistência de payloads (Sev. Baixa):** confirmado que `reset-password`, `change-password`, `users`, `courses` e `disciplines` usam o mesmo padrão de erro `{"error": ...}` e status HTTP coerentes (400/401/403/404/204).
- [x] **Revisão de segurança de paginação (Sev. Baixa):** confirmado que `get_pagination_params()` é o único ponto de leitura de `page`/`size` em todas as rotas paginadas; `size` nunca excede 100.
- [x] **Cobertura da Rodada 3 (Sev. Baixa):** novo teste `test_login_invalid_types` (login com tipos inválidos e strings em branco → 400) e asserção de `nome` > 255 no PUT de disciplina → 400.
- [x] Suíte executada após a Rodada 3: **42 testes passando, 0 falhas, 0 erros**.

## 3. Protocolo de Atualização Contínua
*Regra:* Após qualquer alteração no código, a IA deve abrir este arquivo e atualizar os checkboxes e os próximos passos.

## 4. Alterações Realizadas (Execução)
- `app/routes/course_routes.py`: DELETE reescrito (sem `.query` em tabela associativa, usa `db.session.get`), PUT e GET por ID adicionados, paginação com metadados.
- `app/routes/discipline_routes.py`: DELETE reescrito, PUT e GET por ID adicionados, GET `/courses/<id>/disciplines`, paginação com metadados.
- `app/services/course_service.py` e `app/services/discipline_service.py`: validação de payload, `db.session.get`, `get_all` com metadados, `update`/`delete` com restrições de integridade.
- `app/services/user_service.py`: `get_all_users` com metadados de paginação; `create_user` usa `db.session.get` com cast de identidade.
- `app/utils.py`: `admin_required` usa `db.session.get` e converte a identidade JWT para inteiro.
- `tde1_database_setup.sql`: script DDL + DML completo.
- `app/errors.py`: novo módulo com error handlers globais em JSON; registrado em `app/__init__.py` via `register_error_handlers(app)`.
- `tests/test_courses.py` e `tests/test_disciplines.py`: cobertura completa de sucesso/falha e paginação.
- Rodada 3 QA: `auth_routes.py` valida tipos de `email`/`senha` (evita 500); `discipline_service.py` limita `nome` a 255 no PUT; testes `test_login_invalid_types` e limite de `nome` adicionados.

## 5. Próximos Passos
- ✅ Fase de TDE1 **concluída com sucesso**: CRUDs, autenticação JWT, error handlers e suíte de testes (43 passando após a Rodada 4 de QA) finalizados e validados.
- ✅ Backlog de QA do TDE1 zerado; não há ajuste bloqueante para repasse aos DEVs.
- Iniciar o **TDE2**: Gestão de Questões, Avaliações e Frontend Angular.
- No início do TDE2, adicionar testes de integração com PostgreSQL e uma rodada de testes de contrato/documentação da API; estes itens não bloqueiam a entrega atual.
