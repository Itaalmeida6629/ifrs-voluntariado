require('dotenv').config()

const http = require('node:http')
const app = require('./src/app')
const initAdmin = require('./src/config/initAdmin')
const logger = require('./src/config/logger')
const prisma = require('./src/config/prismaClient')
const PORT = process.env.PORT || 3000
const HOST = process.env.HOST || '0.0.0.0'

let servidor

async function startServer() {
  try {
    await initAdmin()

    servidor = http.createServer(app)
    servidor.listen(PORT, HOST, () => {
      logger.info('Servidor iniciado com sucesso', { port: PORT })
    })
  } catch (error) {
    logger.error('Falha ao inicializar o administrador', { name: error.name, code: error.code })
    process.exitCode = 1
  }
}

async function desconectarRecursos() {
  await prisma.$disconnect()
}

async function encerrarServidor(signal) {
  logger.warn('Servidor encerrando', { signal })

  if (!servidor) {
    await desconectarRecursos()
    process.exit(0)
    return
  }

  servidor.close(async (error) => {
    try {
      await desconectarRecursos()
    } catch (disconnectError) {
      logger.error('Falha ao desconectar o banco', { name: disconnectError.name, code: disconnectError.code })
      process.exitCode = 1
    }

    if (error) {
      logger.error('Falha ao encerrar o servidor', { name: error.name, code: error.code })
      process.exitCode = 1
      return
    }

    process.exit(0)
  })
}

process.on('SIGINT', () => void encerrarServidor('SIGINT'))
process.on('SIGTERM', () => void encerrarServidor('SIGTERM'))

startServer()
