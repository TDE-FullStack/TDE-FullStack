# AvaliaFlow — Sistema Full Stack de Gestão de Avaliações

Aplicação **Full Stack** desenvolvida em **Python/Flask** (Backend REST API) e **Angular + Tailwind CSS** (Frontend Web) para gerenciamento de estrutura curricular (cursos e disciplinas), banco de questões, montagem de avaliações e exportação oficial em PDF.

Este guia reúne o passo a passo completo para **subir o backend e o frontend, inicializar o banco com dados de demonstração, acessar como Administrador ou Docente e testar todas as funcionalidades**.

**Repositório GitHub:** [TDE-FullStack](https://github.com/TDE-FullStack/TDE-FullStack.git)

## Equipe:
- Daniel Marques Carvalho
- Guilherme Brito dos Santos
- Maria Ellen de Jesus Pedreira Santana
- Paulo Ayran Silva de Souza Pinheiro de Assis
- William Costa Correia

---

## 1. Requisitos

- **Python 3.10+** (`python --version`)
- **pip** (`python -m pip --version`)
- **Node.js 20+ e npm** (`node -v` e `npm -v`) — para executar o frontend Angular
- Nenhum servidor de banco de dados externo é necessário: o projeto utiliza **SQLite** local.

---

## 2. Passo a Passo para Executar o Projeto

A API Flask fica na **raiz** do repositório (`app/`, `run.py`, `scripts/`) e a aplicação web Angular fica na pasta `frontend/`.

### 2.1. Subir o Backend (API Flask)

Abra um terminal na **raiz do projeto**:

#### Criar e ativar o ambiente virtual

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

#### Instalar as dependências Python

```bash
python -m pip install -r requirements.txt
```

#### Configurar as variáveis de ambiente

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
CORS_ORIGINS="http://localhost:4200,http://127.0.0.1:4200"
AUTO_INIT_DB="true"

# Credenciais do administrador criado pelo seed (scripts/init_db.py)
ADMIN_EMAIL="admin@email.com"
ADMIN_PASSWORD="admin123"
```

#### Criar o banco, o Admin e os dados de exemplo (seed)

```bash
python scripts/init_db.py
```

Esse comando é idempotente (**não apaga dados existentes**) e prepara:
- a pasta `instance/` e todas as tabelas do banco SQLite;
- o usuário **Administrador** padrão (`admin@email.com` / `admin123`) e um docente de exemplo (`autor@email.com` / `autor123`);
- cursos, disciplinas e template oficial de demonstração.

> Para recriar o banco do zero a qualquer momento, apague `instance/tde1.sqlite` e rode `python scripts/init_db.py` novamente.

#### Iniciar o servidor da API

```bash
python run.py
```

A API ficará disponível em:
```
http://127.0.0.1:5001/
```

---

### 2.2. Subir o Frontend (Angular)

Abra um **segundo terminal** na pasta `frontend/`:

```powershell
cd frontend
npm install
npm start
```

A aplicação web ficará disponível em:
```
http://localhost:4200/
```

*(Caso a porta `4200` esteja em uso ou configurada diferente no `package.json`, utilize a URL exibida pelo Angular CLI no terminal.)*

---

## 3. Credenciais de Acesso (Demonstração)

| Perfil | E-mail | Senha | Permissões |
|---|---|---|---|
| **Administrador** | `admin@email.com` | `admin123` | Gerencia cursos, disciplinas, templates PDF, usuários e vínculos acadêmicos |
| **Docente / Autor** | `autor@email.com` | `autor123`| Cria questões e monta/exporta avaliações nas disciplinas vinculadas |

---

## 4. Funcionalidades do Sistema Web (AvaliaFlow)

- **Autenticação JWT & Controle de Acesso:** Login com persistência de sessão, renovação/expiração automática (`401`) e proteção de rotas por perfil (`admin` vs. `autor`).
- **Dashboard Acadêmico:** Indicadores em tempo real de cursos ativos, disciplinas, banco de questões e avaliações geradas, além dos vínculos do docente logado.
- **Estrutura Curricular (`/courses`):** Navegação por curso, filtragem de disciplinas por nome e CRUD administrativo completo.
- **Banco de Questões (`/questions`):** Cadastro e edição de questões **objetivas (múltipla escolha)** e **discursivas (abertas)** com filtros por disciplina, tipo, dificuldade, busca no enunciado e paginação.
- **Avaliações & Exportação PDF (`/exams`):** Montagem de provas selecionando questões do banco com atribuição de pontuação individual, listagem paginada e exportação direta em **PDF** utilizando templates institucionais.
- **Administração de Usuários (`/users`):** Cadastro de docentes/administradores, redefinição de senhas e associação dinâmica de **cursos** e **disciplinas** permitidas para cada docente.
- **Meu Perfil (`/profile`):** Edição dos próprios dados cadastrais (`nome` e `email`) e alteração segura de senha.

---

## 5. Referência Resumida dos Endpoints (API)

Legenda: 🔓 público · 🔐 requer JWT · 👑 apenas Admin

| Domínio | Método | Rota | Acesso | Descrição |
|---|---|---|---|---|
| **Sistema** | `GET` | `/` | 🔐 | Health check (`{"status": "online"}`) |
| **Auth** | `POST` | `/api/login` | 🔓 | Autentica e retorna o token JWT |
| **Cursos** | `GET` | `/api/courses` | 🔐 | Lista cursos (paginado: `?page=&size=`) |
| **Cursos** | `GET` | `/api/courses/<id>/disciplines` | 🔐 | Lista disciplinas de um curso (paginado) |
| **Cursos** | `POST / PUT / DELETE` | `/api/courses` (`/<id>`) | 👑 | Cria, atualiza ou remove curso |
| **Disciplinas** | `GET` | `/api/disciplines` | 🔐 | Lista disciplinas (paginado) |
| **Disciplinas** | `POST / PUT / DELETE` | `/api/disciplines` (`/<id>`) | 👑 | Cria, atualiza ou remove disciplina |
| **Questões** | `GET` | `/api/questions` | 🔐 | Lista questões com filtros (`?disciplina_id=&tipo=&dificuldade=&search=&page=&size=`) |
| **Questões** | `GET` | `/api/disciplines/<id>/questions` | 🔐 | Lista questões de uma disciplina (paginado e filtrável) |
| **Questões** | `POST / PUT / DELETE` | `/api/questions` (`/<id>`) | 🔐 | Cria, edita ou remove questão (autor/admin) |
| **Avaliações** | `GET` | `/api/evaluations` | 🔐 | Lista avaliações (paginado) |
| **Avaliações** | `GET` | `/api/disciplines/<id>/evaluations` | 🔐 | Lista avaliações de uma disciplina (paginado) |
| **Avaliações** | `POST / PUT / DELETE` | `/api/evaluations` (`/<id>`) | 🔐 | Cria, edita ou remove avaliação (autor/admin) |
| **Exportação** | `POST` | `/api/evaluations/<id>/generate-pdf` | 🔐 | Gera o arquivo PDF da avaliação |
| **Templates** | `GET / POST / PUT / DELETE` | `/api/templates` (`/<id>`) | 🔐 / 👑 | Lista (`GET`) ou gerencia (`POST/PUT/DELETE`) templates de PDF |
| **Usuários** | `GET / POST / DELETE` | `/api/users` (`/<id>`) | 👑 | Lista, cria ou remove usuários |
| **Usuários** | `PUT` | `/api/users/<id>` | 🔐 | Atualiza `nome`/`email` do próprio usuário |
| **Usuários** | `PUT` | `/api/users/<id>/change-password` | 🔐 | Altera a própria senha |
| **Usuários** | `POST` | `/api/users/<id>/reset-password` | 👑 | Redefine a senha de um usuário |
| **Vínculos** | `POST / DELETE` | `/api/users/<id>/courses/<cid>` | 👑 | Vincula/desvincula curso ao usuário |
| **Vínculos** | `POST / DELETE` | `/api/users/<id>/disciplines/<did>` | 👑 | Vincula/desvincula disciplina ao usuário |

---

## 6. Testes Automatizados

### Backend (Pytest)
A suíte de testes utiliza **Pytest** com banco SQLite em memória (isolado do banco local). A partir da **raiz do projeto**:

```bash
python -m pytest -v
```

### Frontend (Angular + Vitest)
A partir da pasta `frontend/`:

```bash
npx ng test --no-watch
```

---

## 7. Tecnologias Utilizadas

### Backend
- **Python 3** & **Flask 3**
- **Flask-SQLAlchemy** (SQLAlchemy 2.0) & **SQLite**
- **Flask-JWT-Extended** (autenticação via Bearer Token)
- **ReportLab** (geração dinâmica de PDFs das avaliações e gabaritos)
- **Pytest** (testes automatizados)

### Frontend
- **Angular** (Standalone Components, Signals e Control Flow `@if`/`@for`)
- **TypeScript** & **RxJS**
- **Tailwind CSS**
- **Vitest** (testes unitários)

---

## 8. Estrutura do Projeto

```
/
├── app/
│   ├── models/       # Entidades SQLAlchemy (Usuario, Curso, Disciplina, Questao, Avaliacao, Template)
│   ├── routes/       # Blueprints REST (/api/...)
│   ├── services/     # Regras de negócio e geração de PDF (ReportLab)
│   ├── errors.py     # Handlers padronizados de erro em JSON (HTTP e JWT)
│   ├── utils.py      # Decoradores (@admin_required), paginação e validação
│   └── __init__.py   # Application Factory, user_lookup_loader e CORS
├── scripts/
│   └── init_db.py    # Seed inicial do banco SQLite
├── tests/            # Testes automatizados (Pytest)
├── frontend/
│   ├── src/
│   │   ├── environments/ # URLs da API por ambiente
│   │   └── app/
│   │       ├── core/     # Guards, Interceptor JWT e Services HTTP
│   │       ├── models/   # Interfaces TypeScript
│   │       ├── pages/    # Login, Dashboard, Courses, Questions, Exams, Users e Profile
│   │       └── shared/   # Componentes globais (Toasts, Modais de Confirmação e Barra de Progresso)
│   └── package.json      # Dependências Angular, Tailwind CSS e scripts
├── requirements.txt  # Dependências Python
├── run.py            # Entry point da API (porta 5001)
└── README.md
```

---

## 9. Solução de Problemas Comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| `RuntimeError: Variaveis de ambiente obrigatorias ausentes` | `.env` não existe na raiz | Copie `.env.example` para `.env` e preencha `DB_URL` e `JWT_SECRET` |
| Frontend não carrega dados ou exibe erro de rede | Backend Flask não está rodando na porta `5001` | Inicie `python run.py` na raiz antes de acessar o frontend |
| `401 Unauthorized` | Token expirado ou ausente | Faça login novamente pela tela `/login` |
| Login falha com `admin@email.com` | Banco ainda não foi populado | Rode `python scripts/init_db.py` na raiz |
| Quero resetar todos os dados | Dados de teste antigos | Apague `instance/tde1.sqlite` e rode `python scripts/init_db.py` |