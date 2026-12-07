const express = require('express')

const router = express.Router()

/**
 * @openapi
 * /health:
 *   get:
 *     tags:
 *       - Monitoramento
 *     summary: Verifica a saúde básica da API
 *     responses:
 *       '200':
 *         description: Aplicação disponível
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  })
})

module.exports = router
