# ARQUIVO HISTÓRICO — NÃO NORMATIVO

CONTEXTO DO PROJETO:
Trabalho Discente Efetivo (TDE 1) - API Flask de Gestão de Avaliações.
A estrutura base já foi migrada para o padrão "Application Factory" com SQLAlchemy e JWT. O .env está configurado (NÃO altere o .env). O ambiente de testes com pytest (usando SQLite em memória) está rodando e o test_auth.py já está passando.

OBJETIVO:
Atue como um Desenvolvedor Backend Sênior e Engenheiro de QA. Sua missão é auditar o que a IA anterior fez, identificar falhas ocultas e me apresentar um plano para finalizar as regras de negócio ausentes.

PASSO 1 - AUDITORIA DE CÓDIGO (Leitura profunda):
Faça a leitura dos arquivos: app/init.py, run.py, e todos os arquivos nas pastas app/models/, app/routes/, app/services/ e tests/.
Verifique especificamente a ausência ou falha nos seguintes pontos:

Tabelas associativas (N:N) para Usuário <-> Curso e Usuário <-> Disciplina.

Implementação de paginação nas rotas GET.

Validação estrita de perfis JWT (bloquear acesso de usuários não-admin em rotas sensíveis).

Restrição de deleção (impedir deleção de Curso com disciplinas ativas, ou Disciplinas com usuários vinculados).

PASSO 2 - ESCOPO PENDENTE:

Usuários: Apenas admin cria/deleta ou reseta senhas de terceiros. Comum altera apenas própria senha/dados.

Cursos: Apenas admin faz POST/PUT/DELETE.

Disciplinas: Apenas admin faz POST/PUT/DELETE. Listagem geral e por ID do curso acessível a todos.

REGRA DE EXECUÇÃO:
NÃO modifique nenhum arquivo de código ainda.
Gere um Relatório de Diagnóstico informando:

O que está correto e estruturado.

Os bugs estruturais e regras ausentes que você encontrou.

O seu plano de ação para resolver os bugs e finalizar os testes (test_users, test_courses, test_disciplines).
