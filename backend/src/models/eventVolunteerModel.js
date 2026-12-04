const prisma = require('../config/prismaClient')
const dataHora = require('../utils/dataHora')

/**
 * Mantém o formato da API para as inscrições retornadas pelo Prisma.
 *
 * @param {Object} inscricao - Inscrição retornada pelo Prisma.
 * @returns {Object} Inscrição no formato da API.
 */
function formatarInscricao({ eventoId, usuarioId, inscritoEm }) {
  return {
    evento_id: eventoId,
    usuario_id: usuarioId,
    inscrito_em: dataHora.formatarDataHora(inscritoEm),
  }
}

/** Operações de persistência das inscrições em eventos. */
class EventVolunteerModel {
  /**
   * Lista os voluntários inscritos em um evento.
   *
   * @param {number|string} eventoId - Identificador do evento.
   * @returns {Promise<Array<Object>>} Inscritos do evento.
   */
  static async findByEventId(eventoId) {
    const inscricoes = await prisma.eventoVoluntario.findMany({
      where: { eventoId: Number(eventoId) },
      orderBy: { inscritoEm: 'asc' },
      include: {
        usuario: { select: { nome: true, email: true, telefone: true, role: true } },
      },
    })

    return inscricoes.map((inscricao) => ({
      ...formatarInscricao(inscricao),
      ...inscricao.usuario,
    }))
  }

  /**
   * Busca uma inscrição específica.
   *
   * @param {number|string} eventoId - Identificador do evento.
   * @param {number|string} usuarioId - Identificador do usuário.
   * @returns {Promise<Object|undefined>} Inscrição encontrada ou undefined.
   */
  static async findByEventAndUser(eventoId, usuarioId) {
    const inscricao = await prisma.eventoVoluntario.findUnique({
      where: { eventoId_usuarioId: { eventoId: Number(eventoId), usuarioId: Number(usuarioId) } },
    })
    if (!inscricao) {
      return undefined
    }

    return formatarInscricao(inscricao)
  }

  /**
   * Conta as inscrições de um evento.
   *
   * @param {number|string} eventoId - Identificador do evento.
   * @returns {Promise<number>} Quantidade de inscritos.
   */
  static async countByEventId(eventoId) {
    return await prisma.eventoVoluntario.count({ where: { eventoId: Number(eventoId) } })
  }

  /**
   * Cria uma inscrição.
   *
   * @param {number|string} eventoId - Identificador do evento.
   * @param {number|string} usuarioId - Identificador do usuário.
   * @returns {Promise<boolean>} Indica se a inscrição foi criada.
   */
  static async create(eventoId, usuarioId) {
    await prisma.eventoVoluntario.create({
      data: { eventoId: Number(eventoId), usuarioId: Number(usuarioId) },
    })
    return true
  }

  /**
   * Remove uma inscrição.
   *
   * @param {number|string} eventoId - Identificador do evento.
   * @param {number|string} usuarioId - Identificador do usuário.
   * @returns {Promise<boolean>} Indica se a inscrição foi removida.
   */
  static async delete(eventoId, usuarioId) {
    try {
      await prisma.eventoVoluntario.delete({
        where: { eventoId_usuarioId: { eventoId: Number(eventoId), usuarioId: Number(usuarioId) } },
      })
      return true
    } catch (error) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }
}

module.exports = EventVolunteerModel
