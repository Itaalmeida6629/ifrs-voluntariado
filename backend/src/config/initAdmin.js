const prisma = require('./prismaClient')
const bcrypt = require('bcryptjs')
const logger = require('./logger')
const validateEmail = require('../utils/validateEmail')
const validateTelefone = require('../utils/validateTelefone')
const normalizarTelefone = require('../utils/normalizarTelefone')

function configurarAdmin() {
  const nome = process.env.ADMIN_NAME
  const email = process.env.ADMIN_EMAIL
  const senha = process.env.ADMIN_PASSWORD
  const telefoneInformado = process.env.ADMIN_PHONE
  const telefone = telefoneInformado ? normalizarTelefone(telefoneInformado) : null

  if (!nome || !email || !senha) {
    throw new Error('Nome, email e senha do administrador são obrigatórios')
  }

  if (!validateEmail(email)) {
    throw new Error('Email do administrador inválido')
  }

  if (senha.length < 6) {
    throw new Error('A senha do administrador deve ter no mínimo 6 caracteres')
  }

  if (telefone !== null && !validateTelefone(telefone)) {
    throw new Error('Telefone do administrador inválido: use apenas números, espaços, parênteses, + e hífen')
  }

  return { nome, email, senha, telefone }
}

async function criarPrimeiroAdmin() {
  const administrador = await prisma.usuario.findFirst({
    where: { role: 'admin' },
    select: { id: true },
  })

  if (administrador) {
    return false
  }

  const { nome, email, senha, telefone } = configurarAdmin()

  logger.info('Nenhum administrador encontrado. Iniciando configuração inicial.')

  const senhaHash = await bcrypt.hash(senha, 10)

  await prisma.usuario.create({
    data: {
      nome,
      email,
      senhaHash,
      telefone,
      role: 'admin',
    },
  })

  logger.info('Primeiro administrador criado com sucesso')
  return true
}

module.exports = criarPrimeiroAdmin
