# IFRS Voluntariado

Sistema monolítico para gerenciamento de voluntários, eventos sociais e inscrições. O backend utiliza Node.js, Express, Prisma e MySQL. O frontend utiliza React, Vite e React Router.

## Funcionalidades

- Autenticação e autorização com JWT.
- Cadastro público e gerenciamento de voluntários.
- Inicialização idempotente do administrador.
- CRUD de eventos sociais.
- Inscrição, listagem e cancelamento de inscrições.
- Controle de eventos finalizados e limite de voluntários.
- Persistência com Prisma, migrations e seed idempotente.
- Logs estruturados com Winston e `requestId`.
- Health check em `/health`.
- Execução gerenciada com PM2.
- Testes unitários, testes de integração e teste E2E de login.
- Swagger/OpenAPI e JSDoc.

## Estrutura

```text
backend/
  prisma/
    migrations/     Migrations e regras de banco
    schema.prisma   Modelos Prisma do domínio
    seed.cjs        Seed idempotente
  src/
    config/         Prisma, logger, Swagger e administrador inicial
    controllers/    Entrada e resposta das requisições
    middlewares/    Autenticação, logs e erros
    models/         Persistência com Prisma
    routes/         Endpoints REST
    services/       Regras de negócio
    utils/          Validações e utilitários
  tests/
    unit/           Testes unitários
    integration/    Testes Jest + Supertest
    *.rest          Requisições REST Client
  ecosystem.config.js
frontend/
  src/              Aplicação React
  tests/            Testes E2E com Selenium
database/
  schema.sql        Script MySQL com estrutura e dados fictícios
```

## Requisitos

- Node.js 24 ou superior.
- MySQL 8 ou MariaDB compatível.
- Chrome e ChromeDriver para o teste E2E.

## Configuração do backend

Na pasta `backend`, instale as dependências:

```bash
npm install
```

Crie `backend/.env` a partir de `backend/.env.example` e informe os dados locais:

```env
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
LOG_LEVEL=info
DATABASE_URL=mysql://root:sua_senha@localhost:3306/voluntariados_db
JWT_SECRET=sua_chave_secreta
ADMIN_NAME=Administrador Inicial
ADMIN_EMAIL=admin@ifrs.edu.br
ADMIN_PASSWORD=uma_senha_com_no_minimo_6_caracteres
ADMIN_PHONE=54999999999
SEED_DEFAULT_PASSWORD=123456
```

Gere o Prisma Client e aplique as migrations:

```bash
npm run prisma:generate
npx prisma migrate deploy --config prisma7.config.ts
npx prisma db seed
```

O seed pode ser executado novamente sem duplicar administrador, usuários, eventos ou inscrições.

Para um banco novo usando o script SQL entregue na prova, execute `database/schema.sql` antes de utilizar o banco. Não aplique o script SQL e as migrations no mesmo banco sem conferir o histórico de migrations.

## Configuração do frontend

Na pasta `frontend`, instale as dependências:

```bash
npm install
```

Crie `frontend/.env` a partir de `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:3000
```

## Execução local

Backend:

```bash
cd backend
npm run dev
```

Frontend, em outro terminal:

```bash
cd frontend
npm run dev
```

A aplicação ficará disponível em `http://localhost:5173` e a API em `http://localhost:3000`.

## Monitoramento

Health check:

```text
GET http://localhost:3000/health
```

O endpoint retorna status, uptime, uso de memória, timestamp e `requestId`.

PM2:

```bash
cd backend
npx pm2 start ecosystem.config.js --env development
npx pm2 logs ifrs-voluntariado-api
npx pm2 monit
npx pm2 stop ifrs-voluntariado-api
```

Os logs estruturados são gravados em `backend/logs/app.log`. Os arquivos de saída e erro do PM2 ficam em `backend/logs/out.log` e `backend/logs/err.log`.

## Testes

### Testes unitários

Executam os services com mocks, sem banco real:

```bash
cd backend
npm test
```

### Testes de integração

Crie `backend/.env.test` a partir de `backend/.env.test.example`. O banco precisa ter nome terminado em `_test`.

```env
DATABASE_URL=mysql://root:sua_senha@localhost:3306/voluntariados_test
TEST_DATABASE_URL=mysql://root:sua_senha@localhost:3306/voluntariados_test
JWT_SECRET=chave-exclusiva-para-testes
```

Aplique as migrations no banco de teste e execute:

```bash
npx prisma migrate deploy --config prisma7.config.ts
npm run test:integration
```

### Teste E2E com Selenium

Inicie o backend e o frontend em terminais separados. Depois execute:

```bash
cd frontend
npm run test:e2e
```

O teste valida login com campos vazios e login válido até o dashboard.

## Documentação da API

Com o backend em execução:

- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/openapi.json`
- Health check: `http://localhost:3000/health`
- JSDoc interno: `npm run docs` dentro de `backend`

## Endpoints principais

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| GET | `/health` | Público | Verifica a saúde básica da API |
| POST | `/auth/login` | Público | Autentica usuário e retorna JWT |
| GET | `/dashboard` | Autenticado | Consulta o usuário autenticado |
| POST | `/volunteers` | Público | Cadastra voluntário |
| GET | `/users` | Admin | Lista usuários |
| GET | `/users/:id` | Admin ou próprio usuário | Consulta usuário |
| PUT | `/users/:id` | Admin ou próprio usuário | Atualiza usuário |
| DELETE | `/users/:id` | Admin | Remove usuário |
| GET | `/events` | Público | Lista eventos |
| GET | `/events/:id` | Público | Consulta evento |
| POST | `/events` | Admin | Cria evento |
| PUT | `/events/:id` | Admin | Atualiza evento |
| DELETE | `/events/:id` | Admin | Remove evento |
| POST | `/events/:eventoId/volunteers` | Voluntário | Realiza inscrição |
| GET | `/events/:eventoId/volunteers` | Admin | Lista inscritos |
| DELETE | `/events/:eventoId/volunteers/me` | Voluntário | Cancela própria inscrição |

## Regras de negócio

- Senhas são armazenadas com bcrypt e nunca retornadas.
- JWT contém `userId`, `email` e `role`, com expiração de uma hora.
- Apenas administradores gerenciam eventos e listam inscritos.
- Usuários comuns acessam apenas o próprio perfil.
- Eventos finalizados não aceitam inscrições.
- Um voluntário não pode se inscrever duas vezes no mesmo evento.
- O limite de voluntários é protegido pelo service e pelo trigger do banco.
- A data final do evento deve ser posterior à data inicial.

## REST Client

As requisições manuais estão em:

- `backend/tests/user.tests.rest`
- `backend/tests/event.tests.rest`
- `backend/tests/event_volunteer.tests.rest`
