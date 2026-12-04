const { v4: uuidv4 } = require('uuid')
const logger = require('../config/logger')

/**
 * Registra o início e o fim da requisição com o mesmo identificador.
 *
 * @param {Object} req - Requisição HTTP.
 * @param {Object} res - Resposta HTTP.
 * @param {Function} next - Próximo middleware.
 */
function requestLogger(req, res, next) {
  const inicio = process.hrtime.bigint()
  const requestId = uuidv4()

  req.requestId = requestId
  res.setHeader('X-Request-Id', requestId)

  const dados = { requestId, method: req.method, url: req.path }
  logger.info('request:start', dados)

  res.once('finish', () => {
    const status = res.statusCode
    const durationMs = Number(process.hrtime.bigint() - inicio) / 1_000_000
    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info'

    logger.log({
      ...dados,
      level,
      message: 'request:finish',
      status,
      durationMs: Number(durationMs.toFixed(2)),
      contentLength: res.getHeader('content-length'),
    })
  })

  next()
}

module.exports = requestLogger
