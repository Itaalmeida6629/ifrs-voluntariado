const logger = require('../config/logger')
const AppError = require('../utils/appError')

// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  const erroAplicacao = err instanceof AppError
  const status = erroAplicacao ? err.statusCode : 500

  logger.log({
    level: status >= 500 ? 'error' : 'warn',
    message: 'request:error',
    requestId: req.requestId,
    method: req.method,
    url: req.path,
    status,
    name: err.name,
    code: err.code,
    reason: erroAplicacao ? err.message : undefined,
    stack: status >= 500 ? err.stack?.match(/^ {4}at .+$/gm)?.join('\n') : undefined,
  })

  return res.status(status).json({
    message: erroAplicacao ? err.message : 'Erro interno do servidor',
    requestId: req.requestId,
  })
}

module.exports = errorMiddleware
