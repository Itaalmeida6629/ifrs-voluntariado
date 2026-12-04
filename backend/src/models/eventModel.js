const prisma = require('../config/prismaClient')
const dataHora = require('../utils/dataHora')

/**
 * Mantém o formato da API para os eventos retornados pelo Prisma.
 *
 * @param {Object} evento - Evento retornado pelo Prisma.
 * @returns {Object} Evento no formato da API.
 */
function formatarEvento(evento) {
  const { dataInicio, dataFim, limiteVoluntarios, criadoEm, ...dados } = evento
  return {
    ...dados,
    data_inicio: dataHora.formatarDataHora(dataInicio),
    data_fim: dataHora.formatarDataHora(dataFim),
    limite_voluntarios: limiteVoluntarios,
    criado_em: dataHora.formatarDataHora(criadoEm),
  }
}

/** Operações de persistência dos eventos no banco de dados. */
class EventModel {
  /**
   * Lista todos os eventos.
   *
   * @returns {Promise<Array<Object>>} Eventos cadastrados.
   */
  static async findAll() {
    const eventos = await prisma.evento.findMany()
    return eventos.map(formatarEvento)
  }

  /**
   * Busca um evento pelo identificador.
   *
   * @param {number|string} id - Identificador do evento.
   * @returns {Promise<Object|undefined>} Evento encontrado ou undefined.
   */
  static async findById(id) {
    const eventoId = Number(id)
    if (!Number.isInteger(eventoId) || eventoId > 2_147_483_647) {
      return undefined
    }

    const evento = await prisma.evento.findUnique({ where: { id: eventoId } })
    if (!evento) {
      return undefined
    }

    return formatarEvento(evento)
  }

  /**
   * Cadastra um evento.
   *
   * @param {Object} evento - Dados do evento.
   * @returns {Promise<number>} ID gerado pelo banco.
   */
  static async create(evento) {
    const { titulo, descricao, local, dataInicio, dataFim, limiteVoluntarios, status } = evento
    const { id } = await prisma.evento.create({
      data: { titulo, descricao, local, dataInicio, dataFim, limiteVoluntarios, status },
      select: { id: true },
    })
    return id
  }

  /**
   * Atualiza os campos permitidos de um evento.
   *
   * @param {number|string} id - Identificador do evento.
   * @param {Object} data - Campos que serão atualizados.
   * @returns {Promise<boolean>} Indica se algum registro foi alterado.
   */
  static async update(id, data) {
    const camposPermitidos = ['titulo', 'descricao', 'local', 'dataInicio', 'dataFim', 'limiteVoluntarios', 'status']
    const campos = {}

    for (const campo of camposPermitidos) {
      if (data[campo] !== undefined) {
        campos[campo] = data[campo]
      }
    }

    if (Object.keys(campos).length === 0) {
      return false
    }

    try {
      await prisma.evento.update({ where: { id: Number(id) }, data: campos, select: { id: true } })
      return true
    } catch (error) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }

  /**
   * Remove um evento.
   *
   * @param {number|string} id - Identificador do evento.
   * @returns {Promise<boolean>} Indica se algum registro foi removido.
   */
  static async delete(id) {
    try {
      await prisma.evento.delete({ where: { id: Number(id) }, select: { id: true } })
      return true
    } catch (error) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }
}

module.exports = EventModel
