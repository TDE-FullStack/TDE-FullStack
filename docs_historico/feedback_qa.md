# ARQUIVO HISTÓRICO — NÃO NORMATIVO

# Feedback de QA — TDE 1 (API Flask de Gestão de Avaliações)
*Revisão: 2026-09-27 (consolidação da 4ª rodada) — Revisor: Jasmine (QA)*

## Veredito
**Aprovado e fechado.** As recomendações das rodadas anteriores foram implementadas e
revalidadas. A suíte conta com **43 testes verdes** (`pytest -q` → 43 passed), sem falhas
ou erros, e não há pendência bloqueante para a entrega nem para o início do TDE2.

## Validação consolidada da rodada
- **Funcional:** autenticação, CRUD de usuários, cursos e disciplinas, permissões, alteração/reset de senha e integridade entre curso e disciplina.
- **Bordas:** corpo ausente ou inválido, campos obrigatórios, tipos inválidos, limites de tamanho, paginação fora do padrão, email duplicado e senha nova igual à atual.
- **Segurança:** rotas de escrita protegidas por perfil admin, alteração de senha limitada ao próprio usuário, JWT inválido/ausente tratado e paginação limitada a 100 itens.
- **Contrato:** respostas de erro usam `{"error": ...}`; DELETE retorna `204 No Content`; consultas públicas de cursos e disciplinas permanecem acessíveis sem JWT.
- **Resultado:** nenhum novo defeito foi identificado; regressão não observada nos 43 testes automatizados.

## Recomendações acatadas nesta rodada

### 1. Leitura pública de Cursos/Disciplinas — APLICADO
- `GET /api/courses`, `GET /api/courses/<id>`, `GET /api/disciplines`,
  `GET /api/disciplines/<id>` e `GET /api/courses/<id>/disciplines` sem `@jwt_required()`,
  conforme escopo ("acessível a todos").
- Escrita (`POST`/`PUT`/`DELETE`) permanece restrita a admin via `@admin_required`.
- Cobertura: `test_list_courses_is_public` e `test_list_disciplines_is_public` substituem os
  antigos testes de exigência de JWT.

### 2. Cobertura de GET por usuário comum — APLICADO
- `test_get_course_by_id_regular_user` e `test_get_discipline_by_id_regular_user` garantem
  leitura autenticada por usuário comum.
- `test_change_password_same_as_current` cobre o 400 quando `nova_senha == senha_atual`.

## Correções herdadas (já verificadas)
- Troca de senha do próprio usuário: `PUT /api/users/<id>/change-password`, `@jwt_required()`
  e checagem `get_jwt_identity() == user_id` (403 para terceiros); `UserService.change_password`
  valida senha atual, persiste novo hash e rejeita senha repetida.
- Tipos de usuário alinhados a `VALID_TIPOS = {'admin', 'autor'}` e ao `CHECK` do DDL;
  `'user'` só aparece intencionalmente em `test_create_user_invalid_tipo` (espera 400).
- `disciplinas.curso_id` referencia `cursos(id)` **sem** `ON DELETE CASCADE`, refletindo o
  bloqueio (400) de `CourseService.delete` com disciplinas vinculadas.
- `UserService.update_self_data` valida formato do email (`'@'` e limite de 255);
  `auth_routes.login` usa `db.session.execute(db.select(Usuario)...)`.

## Pontos positivos
- Suíte estável e ampliada: 43 testes verdes, sem regressões.
- Separação de responsabilidades: validação de negócio no service, de formato na rota,
  de permissão em `admin_required` / checagem de identidade na rota.
- Paginação segura (`get_pagination_params`, `max_size=100`) com defaults para entradas
  inválidas (`test_pagination_attack_and_invalid_types`).
- DELETE retorna 204 sem corpo; `request.get_json(silent=True)` evita 500 em corpo inválido.
- Error handlers JWT padronizados em JSON.

## Ajustes recomendados para o próximo ciclo (não bloqueantes)
1. **Integração com PostgreSQL:** executar a suíte também contra o banco-alvo, além do SQLite de testes, para validar diferenças de constraint, tipos e transações.
2. **Contrato da API:** manter uma especificação OpenAPI/Swagger atualizada, incluindo schemas de sucesso e erro, parâmetros de paginação e códigos HTTP.
3. **Testes de integração:** acrescentar cenários de concorrência e rollback para operações de escrita quando a implementação do TDE2 evoluir.

## Recomendação
Entrega **aprovada**. Backlog do TDE1 zerado; os itens acima devem ser considerados no planejamento do TDE2 e não impedem o repasse para os DEVs.
