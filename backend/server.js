require('dotenv').config()

const app = require('./src/app')
const initAdmin = require('./src/config/initAdmin')
const logger = require('./src/config/logger')
const PORT = process.env.PORT || 3000

async function startServer() {
  try {
    await initAdmin()

    app.listen(PORT, () => {
      logger.info('Servidor iniciado com sucesso', { port: PORT })
    })
  } catch (error) {
    logger.error('Falha ao inicializar o administrador', { name: error.name, code: error.code })
    process.exitCode = 1
  }
}

startServer()
