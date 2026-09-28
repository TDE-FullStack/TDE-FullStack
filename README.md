# TDE1 - API de Gestão de Avaliações (Full Stack)

Aplicação backend em **Python/Flask** para gerenciamento de cursos, disciplinas e usuários, desenvolvida como parte do Trabalho de Desenvolvimento de Engenharia (TDE) do curso de Engenharia da Computação.

Este guia foi escrito para que qualquer pessoa (inclusive o professor) consiga **subir o projeto, criar/logar como Admin e testar todos os endpoints pelo Postman** sem dificuldade.

## Equipe:
- Daniel Marques Carvalho
- Guilherme Brito dos Santos
- Maria Ellen de Jesus Pedreira Santana
- Paulo Ayran Silva de Souza Pinheiro de Assis
- William Costa Correia

---

## 1. Requisitos

- **Python 3.10+** instalado (`python --version`)
- **pip** (`python -m pip --version`)
- **Postman** (Desktop ou Web) — opcional, apenas para testar as requisições
- Nenhum servidor de banco de dados externo é necessário: usamos **SQLite** local

---

## 2. Passo a passo (do zero até testar)

### 2.1. Clonar / abrir o projeto

Entre na pasta raiz do projeto (a que contém `run.py`, `app/` e `requirements.txt`).

> Todos os comandos abaixo devem ser executados **na raiz do projeto**.

### 2.2. Criar e ativar o ambiente virtual (recomendado)

Windows (PowerShell):
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Linux / macOS:
```bash
python -m venv .venv
source .venv/bin/activate
```

### 2.3. Instalar as dependências

```bash
python -m pip install -r requirements.txt
```

### 2.4. Configurar as variáveis de ambiente

Copie o arquivo de exemplo e ajuste os valores:

Windows (PowerShell):
```powershell
Copy-Item .env.example .env
```

Linux / macOS:
```bash
cp .env.example .env
```

Conteúdo esperado do `.env`:

```env
DB_URL="sqlite:///instance/tde1.sqlite"
JWT_SECRET="troque-por-um-segredo-aleatorio-de-32-caracteres-ou-mais"
AUTO_INIT_DB="true"

# Credenciais do administrador criado pelo seed (scripts/init_db.py)
ADMIN_EMAIL="admin@email.com"
ADMIN_PASSWORD="admin123"
```

- `DB_URL` — banco local oficial (SQLite em `instance/tde1.sqlite`). Não precisa de servidor externo.
- `JWT_SECRET` — chave para assinar os tokens JWT. **Obrigatória**; troque por um valor aleatório.
- `AUTO_INIT_DB` — quando `true`, cria as tabelas ausentes na subida (conveniência de dev). **Nunca apaga dados.**
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — usados **apenas** pelo seed para criar o Admin.

### 2.5. Criar o banco, o Admin e os dados de exemplo (seed)

```bash
python scripts/init_db.py
```

Esse comando (idempotente, **não apaga dados existentes**):

- cria a pasta `instance/` e as tabelas, se não existirem;
- cria o usuário **Admin** (padrão: `admin@email.com` / `admin123`);
- insere 3 cursos e 5 disciplinas de demonstração.

Saída esperada (exemplo):

```
[seed] banco: sqlite:///.../instance/tde1.sqlite
[seed] admin criado: admin@email.com (senha temporária; altere após o primeiro login)
[seed] 3 cursos inseridos
[seed] 5 disciplinas processadas
[seed] concluído. Nenhum dado existente foi apagado.
```

> Para recriar tudo do zero, apague o arquivo `instance/tde1.sqlite` e rode o seed novamente.

### 2.6. Subir a aplicação

```bash
python run.py
```

A API ficará disponível em:

```
http://127.0.0.1:5001/
```

Teste rápido no navegador: acesse `http://127.0.0.1:5001/` — deve retornar um JSON com `"status": "online"`.

---

## 3. Credenciais do Admin (para testes)

| Campo | Valor |
|---|---|
| E-mail | `admin@email.com` |
| Senha  | `admin123` |

> É uma credencial **temporária de demonstração**, armazenada apenas como hash (Werkzeug/scrypt). Troque a senha após o primeiro login em qualquer ambiente real.
> Para usar outras credenciais, altere `ADMIN_EMAIL` / `ADMIN_PASSWORD` no `.env` **antes** de rodar `python scripts/init_db.py`.

---

## 4. Testando pelo Postman

### 4.1. Configuração inicial

1. Abra o Postman e crie uma **Collection** (ex.: `TDE1 - API`).
2. Crie uma variável de coleção chamada `base_url` com o valor:
   ```
   http://127.0.0.1:5001
   ```
3. Em cada requisição, use `{{base_url}}` antes do caminho (ex.: `{{base_url}}/api/login`).

### 4.2. Passo 1 — Login (obter o token JWT)

- **Método:** `POST`
- **URL:** `{{base_url}}/api/login`
- **Body → raw → JSON:**
  ```json
  {
    "email": "admin@email.com",
    "senha": "admin123"
  }
  ```

Resposta esperada (**200**):
```json
{ "access_token": "eyJhbGciOiJIUzI1NiIs..." }
```

Copie o valor de `access_token`.

### 4.3. Passo 2 — Autenticar as próximas requisições

Nas rotas protegidas, vá em **Authorization**:

- **Type:** `Bearer Token`
- **Token:** cole o `access_token` obtido no login

> Dica: salve o token em uma variável de coleção `{{token}}` e use `Bearer {{token}}`.

### 4.4. Passo 3 — Criar um usuário (apenas Admin)

- **Método:** `POST`
- **URL:** `{{base_url}}/api/users`
- **Authorization:** Bearer Token (do Admin)
- **Body → raw → JSON:**
  ```json
  {
    "nome": "Maria Souza",
    "email": "maria@email.com",
    "senha": "senha123",
    "tipo": "autor"
  }
  ```

Resposta esperada (**201**): dados do usuário criado.

> `tipo` aceita `"admin"` ou `"autor"`.

### 4.5. Passo 4 — Listar usuários (apenas Admin)

- **Método:** `GET`
- **URL:** `{{base_url}}/api/users?page=1&size=10`
- **Authorization:** Bearer Token (do Admin)

Resposta (**200**): objeto paginado com `items`, `total`, `page`, `size`, `pages`.

---

## 5. Referência de Endpoints

Legenda: 🔓 público · 🔐 requer JWT · 👑 apenas Admin

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/` | 🔓 | Health check (`{"status": "online"}`) |
| `POST` | `/api/login` | 🔓 | Autentica e retorna o token JWT |
| `GET` | `/api/courses` | 🔓 | Lista cursos (paginado: `?page=&size=`) |
| `GET` | `/api/courses/<id>` | 🔓 | Busca curso por ID |
| `POST` | `/api/courses` | 👑 | Cria curso |
| `PUT` | `/api/courses/<id>` | 👑 | Atualiza curso |
| `DELETE` | `/api/courses/<id>` | 👑 | Remove curso |
| `GET` | `/api/disciplines` | 🔓 | Lista disciplinas (paginado) |
| `GET` | `/api/disciplines/<id>` | 🔓 | Busca disciplina por ID |
| `GET` | `/api/courses/<id>/disciplines` | 🔓 | Lista disciplinas de um curso (paginado) |
| `POST` | `/api/disciplines` | 👑 | Cria disciplina |
| `PUT` | `/api/disciplines/<id>` | 👑 | Atualiza disciplina |
| `DELETE` | `/api/disciplines/<id>` | 👑 | Remove disciplina |
| `POST` | `/api/users` | 👑 | Cria usuário |
| `GET` | `/api/users` | 👑 | Lista usuários (paginado) |
| `PUT` | `/api/users/<id>` | 🔐 (próprio usuário) | Atualiza `nome`/`email` do próprio usuário |
| `PUT` | `/api/users/<id>/change-password` | 🔐 (próprio usuário) | Altera a própria senha |
| `POST` | `/api/users/<id>/reset-password` | 👑 | Reseta a senha de um usuário |
| `DELETE` | `/api/users/<id>` | 👑 | Remove usuário |

### Exemplos de payload

**Criar/atualizar curso** (`POST` / `PUT /api/courses`):
```json
{
  "nome": "Engenharia de Software",
  "descricao": "Curso de graduação",
  "formato_aula": "presencial"
}
```
> `formato_aula` aceita: `"presencial"`, `"EAD"` ou `"semi-presencial"`.

**Criar/atualizar disciplina** (`POST` / `PUT /api/disciplines`):
```json
{
  "nome": "Programação Web",
  "descricao": "Desenvolvimento de aplicações web",
  "carga_horaria": 80,
  "turno": "Noturno",
  "curso_id": 1
}
```
> `turno` aceita: `"Vespertino"` ou `"Noturno"`. `curso_id` deve existir.

**Alterar a própria senha** (`PUT /api/users/<id>/change-password`):
```json
{
  "senha_atual": "admin123",
  "nova_senha": "novaSenha123"
}
```

**Resetar senha (Admin)** (`POST /api/users/<id>/reset-password`):
```json
{
  "nova_senha": "senhaTemporaria123"
}
```

### Códigos de resposta

- `200` / `201` — sucesso
- `204` — exclusão bem-sucedida (sem corpo)
- `400` — payload inválido/ausente
- `401` — não autenticado (token ausente/inválido) ou credenciais inválidas
- `403` — autenticado, mas sem permissão
- `404` — recurso não encontrado

Erros seguem o contrato: `{ "error": "mensagem" }`.

---

## 6. Fluxo rápido sugerido para o professor

1. `python -m pip install -r requirements.txt`
2. `python scripts/init_db.py`  → cria banco + Admin + dados de exemplo
3. `python run.py`  → sobe a API em `http://127.0.0.1:5001`
4. No Postman: `POST {{base_url}}/api/login` com `admin@email.com` / `admin123` → copie o token
5. Use o token como **Bearer Token** e teste:
   - `POST {{base_url}}/api/courses` (criar curso) → **201**
   - `GET {{base_url}}/api/courses` (listar) → **200**
   - `POST {{base_url}}/api/users` (criar usuário) → **201**
   - Repita `POST /api/courses` **sem** token → deve retornar **401**

---

## 7. Testes automatizados

A suíte usa **Pytest** com SQLite em memória (isolado do banco real). Rode a partir da raiz:

```bash
python -m pytest -v                       # suíte completa
python -m pytest -q                       # resumido

# por domínio
python -m pytest tests/test_auth.py -v
python -m pytest tests/test_users.py -v
python -m pytest tests/test_courses.py -v
python -m pytest tests/test_disciplines.py -v
python -m pytest tests/test_db_session.py -v
```

---

## 8. Solução de problemas

| Sintoma | Causa provável | Solução |
|---|---|---|
| `RuntimeError: Variaveis de ambiente obrigatorias ausentes: DB_URL, JWT_SECRET` | `.env` não existe ou está incompleto | Copie `.env.example` para `.env` e preencha os valores |
| `401 Unauthorized` nas rotas protegidas | Token ausente/expirado ou header mal formatado | Faça login novamente e envie `Authorization: Bearer <token>` |
| `403 Acesso negado` | Usuário logado não é `admin` | Use as credenciais do Admin (`admin@email.com`) |
| Login retorna `401 Credenciais inválidas` | Admin ainda não foi criado ou senha diferente | Rode `python scripts/init_db.py` e confira `ADMIN_PASSWORD` no `.env` |
| Erro de porta em uso | Porta `5001` ocupada | Encerre o processo anterior ou ajuste a porta em `run.py` |
| Quero começar do zero | Dados antigos no banco | Apague `instance/tde1.sqlite` e rode `python scripts/init_db.py` |

---

## 9. Tecnologias

- Python 3
- Flask 3
- Flask-SQLAlchemy (SQLAlchemy 2.0)
- Flask-JWT-Extended (autenticação JWT)
- Werkzeug (hash de senhas — scrypt)
- SQLite (banco local oficial — `instance/tde1.sqlite`)
- Pytest (testes automatizados)

---

## 10. Estrutura do Projeto

```
/
├── app/
│   ├── models/       # Entidades e tabelas SQLAlchemy
│   ├── routes/       # Blueprints do Flask (endpoints da API)
│   ├── services/     # Regras de negócio
│   ├── utils.py      # Decoradores (@admin_required) e utilitários
│   ├── errors.py     # Handlers globais de erro (JSON)
│   └── __init__.py   # Application Factory
├── tests/            # Testes automatizados (Pytest)
├── scripts/
│   └── init_db.py    # Seed: cria schema, Admin e dados de exemplo
├── postman/          # Espaço para coleções Postman
├── instance/         # Banco SQLite local (tde1.sqlite) — gerado em runtime
├── tde1_database_setup.sql   # Schema de referência (SQLite)
├── .env / .env.example
├── requirements.txt  # Dependências Python
└── run.py            # Entry point da aplicação (porta 5001)
```

---

## 11. Documentação complementar

- [`Arquitetura.md`](Arquitetura.md) — arquitetura operacional, mapa de arquivos e decisões de banco.
- [`Relatorio.md`](Relatorio.md) — status operacional e histórico de correções.
- [`PLANO_DE_ACAO_TDE2.md`](PLANO_DE_ACAO_TDE2.md) — plano de evolução para o TDE2.

> Observação: os endpoints de vínculo `usuario_curso` e `usuario_disciplina` **não** existem no TDE1; são escopo explícito do TDE2.
