jest.mock('../../src/config/logger', () => ({
  info: jest.fn(),
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  http: jest.fn(),
}))

const path = require('node:path')

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env.test'),
  quiet: true,
})

const request = require('supertest')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { v4: uuidv4 } = require('uuid')

const urlBancoTeste = process.env.TEST_DATABASE_URL

if (!urlBancoTeste?.startsWith('mysql://') || !new URL(urlBancoTeste).pathname.endsWith('_test')) {
  throw new Error('Configure TEST_DATABASE_URL para um banco MySQL com nome terminado em _test.')
}

process.env.DATABASE_URL = urlBancoTeste
process.env.JWT_SECRET = 'chave-exclusiva-para-testes'

const app = require('../../src/app')
const prisma = require('../../src/config/prismaClient')

const identificador = uuidv4()
const senha = 'senha-de-teste'

const admin = {
  email: `admin-${identificador}@example.test`,
  senha,
}

const voluntario = {
  email: `voluntario-${identificador}@example.test`,
  senha,
}

const dadosEvento = {
  titulo: `Evento de integração ${identificador}`,
  local: 'Campus',
  data_inicio: '2026-12-20 08:00:00',
  data_fim: '2026-12-20 12:00:00',
}

const tituloListagem = `${dadosEvento.titulo} - listagem`

async function esperarErro(requisicao, status, message) {
  const resposta = await requisicao.expect(status)

  expect(resposta.body).toMatchObject({ message })
  expect(resposta.body.requestId).toEqual(expect.any(String))
}

beforeAll(async () => {
  const senhaHash = await bcrypt.hash(senha, 10)

  await prisma.usuario.createMany({
    data: [
      {
        nome: 'Administrador de teste',
        email: admin.email,
        senhaHash,
        role: 'admin',
      },
      {
        nome: 'Voluntário de teste',
        email: voluntario.email,
        senhaHash,
        role: 'voluntario',
      },
    ],
  })
})

afterAll(async () => {
  try {
    await prisma.evento.deleteMany({
      where: {
        titulo: {
          in: [dadosEvento.titulo, tituloListagem],
        },
      },
    })

    await prisma.usuario.deleteMany({
      where: {
        email: {
          in: [admin.email, voluntario.email],
        },
      },
    })
  } finally {
    await prisma.$disconnect()
  }
})

describe('POST /auth/login', () => {
  test('retorna 200 e um JWT válido para o administrador cadastrado', async () => {
    const resposta = await request(app).post('/auth/login').send(admin).expect(200)

    expect(jwt.verify(resposta.body.token, process.env.JWT_SECRET)).toMatchObject({
      userId: expect.any(Number),
      email: admin.email,
      role: 'admin',
    })
  })

  test('retorna 401 quando a senha é incorreta', async () => {
    await esperarErro(
      request(app)
        .post('/auth/login')
        .send({
          ...admin,
          senha: 'senha-incorreta',
        }),
      401,
      'Email ou senha incorretos'
    )
  })

  test('retorna 400 quando falta a senha', async () => {
    await esperarErro(request(app).post('/auth/login').send({ email: admin.email }), 400, 'senha é obrigatória')
  })
})

describe('GET /events', () => {
  test('lista um evento gravado no banco sem exigir autenticação', async () => {
    const evento = await prisma.evento.create({
      data: {
        titulo: tituloListagem,
        local: dadosEvento.local,
        dataInicio: new Date('2026-12-20T08:00:00Z'),
        dataFim: new Date('2026-12-20T12:00:00Z'),
      },
    })

    const resposta = await request(app).get('/events').expect(200)

    expect(resposta.body.find(({ id }) => id === evento.id)).toMatchObject({
      ...dadosEvento,
      titulo: tituloListagem,
      limite_voluntarios: 20,
      status: 'agendado',
    })
  })
})

describe('POST /events', () => {
  let tokenAdmin
  let tokenVoluntario

  beforeAll(async () => {
    const loginAdmin = await request(app).post('/auth/login').send(admin).expect(200)

    const loginVoluntario = await request(app).post('/auth/login').send(voluntario).expect(200)

    tokenAdmin = loginAdmin.body.token
    tokenVoluntario = loginVoluntario.body.token
  })

  test('retorna 201 e salva o evento quando o administrador envia dados válidos', async () => {
    const resposta = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send(dadosEvento)
      .expect(201)

    expect(resposta.body).toMatchObject({
      message: 'Evento criado com sucesso',
      event: {
        ...dadosEvento,
        id: expect.any(Number),
        limite_voluntarios: 20,
        status: 'agendado',
      },
    })

    await request(app).get(`/events/${resposta.body.event.id}`).expect(200, resposta.body.event)
  })

  test('retorna 401 quando não há token', async () => {
    await esperarErro(request(app).post('/events').send(dadosEvento), 401, 'Token não fornecido')
  })

  test('retorna 403 quando um voluntário tenta criar um evento', async () => {
    await esperarErro(
      request(app).post('/events').set('Authorization', `Bearer ${tokenVoluntario}`).send(dadosEvento),
      403,
      'Acesso negado: função insuficiente'
    )
  })

  test('retorna 400 quando a data de fim é anterior à de início', async () => {
    await esperarErro(
      request(app)
        .post('/events')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          ...dadosEvento,
          data_fim: '2026-12-20 07:00:00',
        }),
      400,
      'A data de término deve ser posterior à data de início'
    )
  })
})
