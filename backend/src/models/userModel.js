const prisma = require('../config/prismaClient')

const camposUsuario = {
  id: true,
  nome: true,
  email: true,
  telefone: true,
  role: true,
  criadoEm: true,
}

/** Operações de persistência dos usuários no banco de dados. */
class UserModel {
  /**
   * Lista os usuários sem retornar as senhas.
   *
   * @returns {Promise<Array<Object>>} Usuários cadastrados.
   */
  static async findAll() {
    const usuarios = await prisma.usuario.findMany({ select: camposUsuario })
    return usuarios.map(({ criadoEm, ...usuario }) => ({
      ...usuario,
      criado_em: criadoEm.toISOString().slice(0, 19).replace('T', ' '),
    }))
  }

  /**
   * Busca um usuário pelo identificador.
   *
   * @param {number|string} id - Identificador do usuário.
   * @returns {Promise<Object|undefined>} Usuário encontrado ou undefined.
   */
  static async findById(id) {
    const usuarioId = Number(id)
    if (!Number.isInteger(usuarioId) || usuarioId > 2_147_483_647) {
      return undefined
    }

    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId }, select: camposUsuario })
    if (!usuario) {
      return undefined
    }

    const { criadoEm, ...dados } = usuario
    return { ...dados, criado_em: criadoEm.toISOString().slice(0, 19).replace('T', ' ') }
  }

  /**
   * Busca um usuário pelo email, incluindo o hash para autenticação.
   *
   * @param {string} email - Email do usuário.
   * @returns {Promise<Object|undefined>} Usuário encontrado ou undefined.
   */
  static async findByEmail(email) {
    const usuario = await prisma.usuario.findUnique({ where: { email }, select: { ...camposUsuario, senhaHash: true } })
    if (!usuario) {
      return undefined
    }

    const { criadoEm, ...dados } = usuario
    return { ...dados, criado_em: criadoEm.toISOString().slice(0, 19).replace('T', ' ') }
  }

  /**
   * Cadastra um usuário.
   *
   * @param {Object} usuario - Dados persistidos do usuário.
   * @returns {Promise<number>} ID gerado pelo banco.
   */
  static async create(usuario) {
    const { nome, email, senhaHash, telefone, role } = usuario
    const { id } = await prisma.usuario.create({
      data: { nome, email, senhaHash, telefone, role },
      select: { id: true },
    })
    return id
  }

  /**
   * Atualiza os campos permitidos de um usuário.
   *
   * @param {number|string} id - Identificador do usuário.
   * @param {Object} data - Campos que serão atualizados.
   * @returns {Promise<boolean>} Indica se algum registro foi alterado.
   */
  static async update(id, data) {
    const camposPermitidos = ['nome', 'email', 'senhaHash', 'telefone', 'role']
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
      await prisma.usuario.update({ where: { id: Number(id) }, data: campos, select: { id: true } })
      return true
    } catch (error) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }

  /**
   * Remove um usuário.
   *
   * @param {number|string} id - Identificador do usuário.
   * @returns {Promise<boolean>} Indica se algum registro foi removido.
   */
  static async delete(id) {
    try {
      await prisma.usuario.delete({ where: { id: Number(id) }, select: { id: true } })
      return true
    } catch (error) {
      if (error.code === 'P2025') {
        return false
      }
      throw error
    }
  }
}

module.exports = UserModel
