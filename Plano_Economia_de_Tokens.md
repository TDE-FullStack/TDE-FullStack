# Plano de ação para economizar tokens

Este documento é um roteiro de execução. O DEV responsável deve seguir as etapas na ordem, marcar cada item concluído e registrar no final os arquivos alterados e os testes executados.

## Objetivo

Reduzir a quantidade de arquivos e informações carregados durante uma tarefa, sem perder regras de negócio, cobertura de testes ou rastreabilidade. A solução deve deixar claro:

- qual documento contém cada regra vigente;
- quais arquivos devem ser lidos para cada tipo de tarefa;
- quais documentos são apenas históricos;
- como validar uma mudança sem executar a suíte inteira a cada tentativa.

## Regras de execução

1. Antes de alterar qualquer arquivo, leia `Arquitetura.md` e este plano.
2. Leia `Relatorio.md` somente para consultar pendências e o último resultado dos testes.
3. Não leia nem inclua no contexto `__pycache__`, `.pytest_cache`, `.env`, `.venv`, arquivos gerados, dependências instaladas ou logs.
4. Trabalhe em um domínio por vez. Para uma alteração de domínio, leia apenas rota, serviço, modelo e testes relacionados.
5. Não duplique contratos em documentos diferentes. Quando encontrar versões conflitantes, mantenha a regra vigente em `Arquitetura.md` e remova a cópia operacional.
6. Após cada etapa, valide a mudança antes de iniciar a próxima.

## Etapa 1 — Criar um mapa operacional de leitura

**Responsável:** DEV de documentação

No início de `Arquitetura.md`, adicione uma seção curta chamada `Mapa de arquivos por tarefa`, contendo uma tabela com, no mínimo, estes domínios:

| Tarefa | Arquivos a ler primeiro |
|---|---|
| Autenticação e sessão | rota, serviço, modelo de usuário, testes de autenticação e sessão |
| Usuários | rota, serviço, modelo de usuário e testes de usuários |
| Cursos | rota, serviço, modelo de curso e testes de cursos |
| Disciplinas | rota, serviço, modelo de disciplina e testes de disciplinas |
| Banco de dados | configuração, sessão, modelos afetados e testes de integração |
| Contratos HTTP | seção de contratos da arquitetura, rota afetada e testes do endpoint |

Para cada linha, use os caminhos reais existentes no repositório. Não liste o projeto inteiro nem arquivos que não sejam necessários para a tarefa.

**Validação:** um DEV deve conseguir escolher o conjunto inicial de arquivos sem abrir diretórios de outros domínios.

## Etapa 2 — Enxugar a documentação operacional

**Responsável:** DEV de documentação

### 2.1 Atualizar `Arquitetura.md`

Mantenha somente informações vigentes e necessárias para implementar e validar mudanças:

- estrutura de rotas, serviços, modelos e testes;
- contratos de entrada e saída;
- autenticação, autorização, validação e paginação;
- fluxo de dados e regras que afetam mais de um domínio;
- mapa de arquivos criado na Etapa 1.

Remova logs, justificativas históricas, decisões já substituídas e descrições repetidas em outros documentos.

### 2.2 Resumir `Relatorio.md`

Substitua o conteúdo acumulado por uma seção operacional curta com:

- estado atual do projeto;
- pendências abertas;
- riscos conhecidos;
- último comando de teste executado e seu resultado;
- próximos passos.

Não copie logs completos, análises antigas ou resultados já encerrados.

### 2.3 Arquivar documentos históricos

Crie uma pasta de histórico, caso ainda não exista, e mova para ela `auditoria_opencode.md` e `feedback_qa.md`. Se mover os arquivos não for adequado ao repositório, mantenha-os no local atual e altere o título para indicar claramente `ARQUIVO HISTÓRICO — NÃO NORMATIVO`.

Atualize referências quebradas após o arquivamento. Documentos históricos não devem ser usados como fonte de regras atuais.

**Validação:** deve existir uma única fonte operacional para cada contrato, e `Relatorio.md` deve poder ser lido rapidamente sem percorrer rodadas antigas de QA.

## Etapa 3 — Reduzir retrabalho de ambiente e testes

**Responsável:** DEV de backend/testes

### 3.1 Fixar dependências

Analise `requirements.txt` e fixe as versões das dependências usadas pelo projeto. Se o padrão adotado for um arquivo de lock, gere ou atualize esse arquivo em vez de manter versões abertas.

Não atualize versões sem necessidade para esta tarefa. Registre no `Relatorio.md` quais versões foram fixadas.

### 3.2 Criar comandos de teste por domínio

Documente no local apropriado do projeto os comandos para executar, separadamente:

- autenticação e sessão;
- usuários;
- cursos;
- disciplinas;
- suíte completa.

Use os caminhos e marcadores reais dos testes. O comando de um domínio deve executar somente seus testes e dependências diretas.

### 3.3 Reutilizar fixtures e helpers

Inspecione os testes existentes e extraia apenas a duplicação recorrente de:

- criação de usuário e dados de domínio;
- autenticação e geração de token;
- payloads válidos e inválidos;
- preparação e limpeza do banco.

Atualize os testes afetados para usar os helpers. Preserve testes isolados e não esconda regras de negócio em fixtures genéricas.

**Validação:** execute primeiro o teste do domínio alterado e depois a suíte completa. Registre os comandos e resultados resumidos em `Relatorio.md`.

## Etapa 4 — Eliminar fontes duplicadas de contrato

**Responsável:** DEV de backend

1. Liste os contratos de resposta, erros, paginação, autenticação e validação descritos no projeto.
2. Escolha `Arquitetura.md` como referência operacional global.
3. Centralize serialização, paginação e respostas de erro no código quando houver implementações repetidas.
4. Atualize rotas e testes para consumirem o formato centralizado.
5. Se for adotada uma especificação OpenAPI, mantenha uma única especificação por domínio ou uma especificação única do projeto; não mantenha descrições divergentes em Markdown e OpenAPI.

**Validação:** para cada contrato, deve ser possível apontar para uma regra documentada, uma implementação e testes correspondentes.

## Etapa 5 — Preparar o próximo ciclo sem ampliar o contexto atual

Execute esta etapa somente depois das anteriores estarem validadas.

1. Separe configurações de desenvolvimento, teste e produção.
2. Retire `debug=True` e `db.create_all()` do fluxo de produção; mantenha a criação automática somente onde for explicitamente necessária para desenvolvimento ou testes.
3. Adote migrações de banco, como Alembic/Flask-Migrate, e documente o comando de criação e aplicação de migrações.
4. Para os domínios de questões e avaliações, use a estrutura vertical existente: rota, serviço, modelo e testes do próprio domínio.
5. Adicione testes de integração com PostgreSQL e testes de contrato apenas quando esses domínios forem implementados.
6. Ao criar consultas, verifique paginação, carregamento seletivo e ausência de N+1. Registre essa verificação no status, sem adicionar detalhes desnecessários à arquitetura.

## Checklist de entrega

- [x] `Arquitetura.md` contém o mapa de arquivos por tarefa e apenas regras vigentes.
- [x] `Relatorio.md` contém somente status, riscos, pendências, próximo passo e último resultado de teste.
- [x] Auditorias e feedbacks antigos estão identificados como históricos e não normativos.
- [x] Dependências estão fixadas ou existe um lockfile adotado pelo projeto.
- [x] Há comandos de teste por domínio e para a suíte completa.
- [x] Fixtures e helpers recorrentes foram reutilizados sem reduzir o isolamento dos testes.
- [x] Contratos de resposta, erro e paginação não estão duplicados ou conflitantes.
- [x] A configuração de produção não executa `debug=True` nem `db.create_all()`.
- [x] Os testes do domínio alterado e a suíte completa foram executados com sucesso.
- [x] `Relatorio.md` registra os arquivos alterados, comandos executados e pendências restantes.

## Critérios de sucesso

O plano estará concluído quando um DEV conseguir iniciar uma tarefa lendo somente este plano, a seção relevante de `Arquitetura.md`, o status atual e os arquivos do domínio afetado. Nenhuma tarefa comum deve exigir a leitura de documentação histórica, de domínios não relacionados ou de logs completos.
