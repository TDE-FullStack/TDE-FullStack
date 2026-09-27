# Plano de Ação para Execução do TDE2

## 1. Objetivo

Evoluir a API Flask de Gestão de Avaliações, preservando a estabilidade do TDE1,
para suportar a gestão de questões e avaliações e preparar a integração com um
frontend Angular. A execução deve ser incremental, testável e compatível com o
contrato já estabelecido pela API.

## 2. Contexto e baseline obrigatório

Antes de iniciar qualquer funcionalidade nova, considerar o seguinte estado como
baseline:

- API construída com Flask, Application Factory, Blueprints e camada de services.
- Persistência com Flask-SQLAlchemy/SQLAlchemy 2.0.
- PostgreSQL como banco-alvo e SQLite em memória nos testes atuais.
- Autenticação JWT com perfis `admin` e `autor`.
- CRUD de usuários, cursos e disciplinas concluído.
- Leitura de cursos e disciplinas pública; operações de escrita restritas a admin.
- Paginação padronizada com `items`, `total`, `page`, `size` e `pages`.
- Erros padronizados como `{"error": "mensagem"}`.
- Exclusões bem-sucedidas retornam `204 No Content` sem corpo.
- Suíte existente aprovada com 43 testes passando.

**Regra de segurança:** não alterar `.env` nem remover, enfraquecer ou reescrever
testes existentes sem justificativa documentada. Toda mudança deve preservar o
comportamento já aprovado.

## 3. Critérios de pronto globais

Uma entrega só pode ser considerada concluída quando:

1. O comportamento foi implementado na camada correta: formato na rota, regra de
   negócio no service e persistência nos models/migrations/scripts SQL.
2. Há testes automatizados para sucesso, validação, autorização, inexistência e
   casos de borda relevantes.
3. A suíte completa existente continua verde.
4. O contrato HTTP documentado informa método, rota, autenticação, payload,
   resposta e códigos de erro.
5. Nenhuma senha ou segredo foi incluído no código, nos testes ou na documentação.
6. As alterações foram revisadas quanto a integridade referencial, transações,
   paginação e compatibilidade com PostgreSQL.

## 4. Fases de execução

### Fase 0 — Preparação e proteção contra regressão

**Responsável:** DEV Backend + QA  
**Dependências:** nenhuma  
**Saída:** baseline reproduzível

- Revisar `README.md`, `Arquitetura.md`, `Relatorio.md` e os testes atuais.
- Executar a suíte completa e registrar o resultado antes de alterar o código.
- Confirmar como o ambiente de teste cria e descarta o banco SQLite.
- Validar que `.env.example` contém apenas configurações seguras e suficientes.
- Criar uma branch ou checkpoint de trabalho para o TDE2.
- Definir a convenção de nomes para entidades, rotas, services, schemas e testes.

**Aceite:** os 43 testes atuais passam e o comando de teste está documentado.

### Fase 1 — Contrato funcional e modelo de domínio

**Responsável:** DEV Backend + Analista/PO  
**Dependências:** Fase 0  
**Saída:** regras aprovadas antes da implementação

Definir e registrar:

- O que é uma questão: enunciado, tipo, alternativas, resposta correta,
  dificuldade, pontuação e status.
- O que é uma avaliação: título, descrição, curso/disciplina, período, duração,
  pontuação total, status e autor responsável.
- Se uma avaliação pode conter questões de múltiplas disciplinas.
- Regras de publicação, edição e arquivamento.
- Quem pode criar, editar, publicar, responder e excluir cada recurso.
- Se questões usadas em avaliações podem ser excluídas ou apenas arquivadas.
- Como são calculados pontos, tentativas, prazo e resultado.
- Estados permitidos e transições válidas para questão, avaliação e tentativa.

**Aceite:** cada regra possui uma decisão explícita; não deixar comportamento
implícito para ser resolvido durante a codificação.

### Fase 2 — Banco de dados e models

**Responsável:** DEV Backend  
**Dependências:** Fase 1  
**Saída:** modelo persistente versionado e consistente

- Modelar as novas tabelas e suas chaves primárias/estrangeiras.
- Definir índices para buscas por curso, disciplina, autor, status e data.
- Definir constraints para campos obrigatórios, limites e valores enumerados.
- Evitar `ON DELETE CASCADE` em relações cuja exclusão deva ser bloqueada.
- Usar relacionamentos N:N somente quando a regra exigir e documentar a tabela
  associativa correspondente.
- Atualizar `tde1_database_setup.sql` ou criar scripts versionados de migração,
  sem destruir dados existentes.
- Criar dados mínimos de desenvolvimento sem utilizar credenciais reais.

**Aceite:** criação limpa do banco funciona; inserções inválidas são rejeitadas;
relações e exclusões obedecem às regras da Fase 1.

### Fase 3 — Services e regras de negócio

**Responsável:** DEV Backend  
**Dependências:** Fase 2  
**Saída:** regras isoladas e reutilizáveis

- Implementar services para questões, avaliações e, se necessário, tentativas e
  resultados.
- Validar tipos, campos obrigatórios, limites de tamanho e valores permitidos.
- Centralizar transações de escrita e realizar rollback em falhas.
- Impedir duplicidade, alterações em recursos publicados e exclusões inválidas.
- Aplicar `db.session.get`/consultas SQLAlchemy 2.0 de forma consistente.
- Retornar erros de domínio previsíveis para as rotas converterem em HTTP.
- Não colocar regra de negócio complexa diretamente nos handlers das rotas.

**Aceite:** services cobrem os fluxos principais e os casos de erro sem depender
de detalhes de requisição HTTP.

### Fase 4 — Rotas, autorização e contrato HTTP

**Responsável:** DEV Backend  
**Dependências:** Fase 3  
**Saída:** API consumível e segura

- Criar Blueprints/endpoints seguindo o padrão `/api/...` já existente.
- Definir claramente quais GETs são públicos e quais exigem JWT.
- Restringir escrita e publicação por perfil e propriedade do recurso.
- Validar JSON com `request.get_json(silent=True)` e retornar 400 para corpo
  ausente, inválido ou incompleto.
- Aplicar a paginação existente, com conversão segura e limite máximo de 100.
- Manter o contrato de erros `{"error": "..."}` e DELETE `204` sem conteúdo.
- Evitar exposição de senha, hash, tokens ou dados internos nas respostas.
- Atualizar documentação de rotas com exemplos de request/response.

**Aceite:** cada endpoint possui autenticação/autorização explícita, status HTTP
consistente e resposta compatível com o frontend futuro.

### Fase 5 — Testes automatizados e qualidade

**Responsável:** DEV Backend + QA  
**Dependências:** Fases 3 e 4  
**Saída:** regressão detectável automaticamente

Adicionar testes, no mínimo, para:

- criação, leitura, atualização, publicação e exclusão/arquivamento;
- payload ausente, JSON inválido, tipos incorretos e limites de tamanho;
- recurso inexistente, conflito e duplicidade;
- usuário sem JWT, JWT inválido, usuário comum e admin;
- autor tentando alterar recurso de outro autor;
- tentativa de excluir ou editar recurso já utilizado/publicado;
- paginação, filtros e ordenação, incluindo valores inválidos e `size > 100`;
- rollback quando uma operação composta falhar;
- integridade referencial e comportamento de concorrência relevante.

Executar em cada entrega:

```bash
python -m pytest -v
```

Depois, executar a mesma suíte contra PostgreSQL, preferencialmente em ambiente
isolado, para capturar diferenças de tipos, constraints e transações que o
SQLite não reproduz.

**Aceite:** novos testes passam, os 43 testes do TDE1 continuam passando e não há
falhas silenciosas ou warnings críticos não analisados.

### Fase 6 — Contrato, integração e frontend Angular

**Responsável:** DEV Backend + DEV Frontend  
**Dependências:** API estabilizada e documentada  
**Saída:** integração ponta a ponta

- Publicar especificação OpenAPI/Swagger com schemas de sucesso e erro.
- Conferir nomes de campos, formatos de data, paginação e códigos HTTP com o
  frontend antes de implementar telas.
- Criar cliente HTTP Angular centralizado para token, erros e base URL.
- Implementar telas por fluxo: autenticação, listagem, formulário, publicação e
  consulta de resultados.
- Não duplicar regra de autorização no frontend; o backend permanece a fonte de
  verdade.
- Tratar loading, estados vazios, erros 400/401/403/404 e expiração do JWT.
- Adicionar testes de integração/contrato para os fluxos críticos.

**Aceite:** um usuário consegue completar os fluxos priorizados no frontend sem
requisições manuais e sem divergência entre UI e contrato da API.

### Fase 7 — Hardening e entrega

**Responsável:** QA + DEV Backend + DEV Frontend  
**Dependências:** Fases 5 e 6  
**Saída:** release candidata

- Revisar permissões endpoint por endpoint.
- Verificar logs sem dados sensíveis e mensagens de erro sem detalhes internos.
- Testar paginação, filtros, payloads grandes e operações repetidas.
- Confirmar configuração de CORS, segredo JWT e conexão de produção sem expor
  valores no repositório.
- Atualizar `README.md`, `Arquitetura.md`, `Relatorio.md` e changelog da entrega.
- Registrar riscos conhecidos, limitações e plano de rollback.
- Executar checklist final e somente então preparar a entrega.

**Aceite:** checklist completo, suíte verde, documentação atualizada e aprovação
de QA/PO.

## 5. Ordem recomendada do backlog

1. Contrato funcional de questões e avaliações.
2. Modelagem e migração do banco.
3. CRUD de questões.
4. CRUD de avaliações e vínculo com questões.
5. Publicação e regras de imutabilidade.
6. Tentativas, correção e resultados, se incluídas no escopo.
7. OpenAPI e testes contra PostgreSQL.
8. Cliente e telas Angular.
9. Hardening, documentação e release.

Não iniciar o frontend antes de estabilizar os nomes dos campos, estados,
permissões e códigos HTTP da API.

## 6. Checklist de repasse para o próximo DEV

- [ ] Li `README.md`, `Arquitetura.md`, `Relatorio.md` e este plano.
- [ ] Confirmei que a suíte baseline passa antes da minha alteração.
- [ ] Tenho as regras de negócio da tarefa escritas e sem ambiguidades.
- [ ] Identifiquei models, services, rotas e testes que serão afetados.
- [ ] Mantive `.env` intacto e não adicionei segredos.
- [ ] Implementei validações e autorização no backend.
- [ ] Adicionei testes de sucesso e falha, incluindo casos de segurança.
- [ ] Atualizei banco, contrato e documentação quando necessário.
- [ ] Executei a suíte completa e validei o resultado.
- [ ] Registrei decisões, limitações e próximos passos.

## 7. Formato obrigatório de cada entrega

Toda tarefa deve ser encerrada com um registro contendo:

- **Objetivo:** o que foi entregue.
- **Arquivos alterados:** models, services, rotas, testes, SQL e documentação.
- **Contrato:** endpoints, payloads e status HTTP adicionados/alterados.
- **Segurança:** autenticação, autorização e dados protegidos.
- **Testes executados:** comando e resultado.
- **Riscos ou pendências:** itens não resolvidos e impacto.
- **Próximo passo:** tarefa imediatamente desbloqueada.
