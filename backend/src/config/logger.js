const path = require('node:path')
const fs = require('node:fs')
const winston = require('winston')

const diretorioLogs = path.resolve(__dirname, '../../logs')
fs.mkdirSync(diretorioLogs, { recursive: true })

const formatoDesenvolvimento = winston.format.combine(
  winston.format.colorize(),
  winston.format.printf(({ timestamp, level, message, ...dados }) => {
    const detalhes = Object.keys(dados).length ? ` ${JSON.stringify(dados)}` : ''
    return `[${timestamp}] ${level}: ${message}${detalhes}`
  })
)

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.timestamp(),
  transports: [
    new winston.transports.Console({
      format: process.env.NODE_ENV === 'development' ? formatoDesenvolvimento : winston.format.json(),
    }),
    new winston.transports.File({
      filename: path.join(diretorioLogs, 'app.log'),
      format: winston.format.json(),
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3,
    }),
  ],
})

module.exports = logger
