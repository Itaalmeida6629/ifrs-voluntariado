const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const swaggerUi = require('swagger-ui-express')
const userRoutes = require('./routes/userRoutes')
const eventRoutes = require('./routes/eventRoutes')
const eventVolunteerRoutes = require('./routes/eventVolunteerRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const requestLogger = require('./middlewares/requestLogger')
const errorMiddleware = require('./middlewares/errorMiddleware')
const specification = require('./config/swagger')

const app = express()

app.use(requestLogger)
app.use(cors())
app.use(helmet())
app.use(express.json())
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  })
})
app.get('/openapi.json', (req, res) => res.json(specification))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specification))
app.use(userRoutes)
app.use(eventRoutes)
app.use(eventVolunteerRoutes)
app.use(dashboardRoutes)
app.use(errorMiddleware)

module.exports = app
