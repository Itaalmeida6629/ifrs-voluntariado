const bcrypt = require('bcryptjs')
const prisma = require('../src/config/prismaClient')
const normalizarTelefone = require('../src/utils/normalizarTelefone')

const eventosSeed = [
  {
    titulo: 'Campanha de doacao de sangue',
    descricao: 'Acao voluntaria em parceria com o hemocentro regional.',
    local: 'Hemocentro Regional',
    dataInicio: new Date('2026-11-07T08:00:00'),
    dataFim: new Date('2026-11-07T12:00:00'),
    limiteVoluntarios: 30,
    status: 'agendado',
  },
  {
    titulo: 'Arrecadacao de alimentos',
    descricao: 'Coleta de alimentos nao pereciveis para familias da regiao.',
    local: 'Campus Bento Goncalves',
    dataInicio: new Date('2026-11-21T09:00:00'),
    dataFim: new Date('2026-11-21T16:00:00'),
    limiteVoluntarios: 20,
    status: 'agendado',
  },
  {
    titulo: 'Mutirao ambiental',
    descricao: 'Limpeza e revitalizacao de uma area verde do municipio.',
    local: 'Parque Municipal',
    dataInicio: new Date('2026-09-12T08:00:00'),
    dataFim: new Date('2026-09-12T13:00:00'),
    limiteVoluntarios: 10,
    status: 'finalizado',
  },
]

async function upsertUsuario({ nome, email, telefone, role, senha }) {
  const usuarioExistente = await prisma.usuario.findUnique({
    where: { email },
  })

  if (usuarioExistente) {
    return usuarioExistente
  }

  if (!senha) {
    throw new Error(`ADMIN_PASSWORD ou SEED_DEFAULT_PASSWORD e obrigatorio para criar ${email}`)
  }

  return prisma.usuario.create({
    data: {
      nome,
      email,
      telefone,
      role,
      senhaHash: await bcrypt.hash(senha, 10),
    },
  })
}

async function upsertEvento(evento) {
  return prisma.evento.upsert({
    where: {
      titulo_dataInicio: {
        titulo: evento.titulo,
        dataInicio: evento.dataInicio,
      },
    },
    update: {},
    create: evento,
  })
}

async function main() {
  const adminName = process.env.ADMIN_NAME
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  const adminPhone = process.env.ADMIN_PHONE
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD || adminPassword

  if (!adminName || !adminEmail) {
    throw new Error('ADMIN_NAME e ADMIN_EMAIL sao obrigatorios')
  }

  const admin = await upsertUsuario({
    nome: adminName,
    email: adminEmail,
    telefone: adminPhone ? normalizarTelefone(adminPhone) : null,
    role: 'admin',
    senha: adminPassword,
  })

  const usuarios = await Promise.all([
    upsertUsuario({
      nome: 'Ana Souza',
      email: 'ana.souza@ifrs.edu.br',
      telefone: '54999991001',
      role: 'voluntario',
      senha: seedPassword,
    }),
    upsertUsuario({
      nome: 'Bruno Lima',
      email: 'bruno.lima@ifrs.edu.br',
      telefone: '54999991002',
      role: 'voluntario',
      senha: seedPassword,
    }),
    upsertUsuario({
      nome: 'Carla Mendes',
      email: 'carla.mendes@ifrs.edu.br',
      telefone: '54999991003',
      role: 'voluntario',
      senha: seedPassword,
    }),
  ])

  const eventos = []
  for (const evento of eventosSeed) {
    eventos.push(await upsertEvento(evento))
  }

  const inscricoes = [
    { eventoId: eventos[0].id, usuarioId: usuarios[0].id },
    { eventoId: eventos[0].id, usuarioId: usuarios[1].id },
    { eventoId: eventos[2].id, usuarioId: usuarios[2].id },
  ]

  for (const inscricao of inscricoes) {
    await prisma.eventoVoluntario.upsert({
      where: {
        eventoId_usuarioId: inscricao,
      },
      update: {},
      create: inscricao,
    })
  }

  console.log(`Seed concluido para ${admin.email}`)
}

main()
  .catch((error) => {
    console.error('Falha ao executar o seed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
