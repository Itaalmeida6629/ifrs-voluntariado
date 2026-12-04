jest.mock('../../src/models/userModel', () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}))
jest.mock('bcryptjs')
jest.mock('jsonwebtoken')

const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const UserModel = require('../../src/models/userModel')
const UserService = require('../../src/services/userService')

describe('UserService', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  describe('login', () => {
    const credenciais = { email: 'ANA@example.test', senha: 'senha-teste' }
    const usuario = { id: 1, email: 'ana@example.test', role: 'voluntario', senhaHash: 'hash-simulado' }

    test('retorna um token quando as credenciais são válidas', async () => {
      UserModel.findByEmail.mockResolvedValue(usuario)
      bcrypt.compare.mockResolvedValue(true)
      jwt.sign.mockReturnValue('token-de-teste')

      const resultado = await UserService.login(credenciais)

      expect(resultado).toEqual({ token: 'token-de-teste' })
      expect(UserModel.findByEmail).toHaveBeenCalledWith(usuario.email)
      expect(bcrypt.compare).toHaveBeenCalledWith(credenciais.senha, usuario.senhaHash)
      expect(jwt.sign).toHaveBeenCalledWith(
        { userId: usuario.id, email: usuario.email, role: usuario.role },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      )
    })

    test('rejeita a senha incorreta sem gerar token', async () => {
      UserModel.findByEmail.mockResolvedValue(usuario)
      bcrypt.compare.mockResolvedValue(false)

      await expect(UserService.login(credenciais)).rejects.toMatchObject({
        statusCode: 401,
        message: 'Email ou senha incorretos',
      })
      expect(jwt.sign).not.toHaveBeenCalled()
    })

    test('rejeita o login quando o e-mail não está cadastrado', async () => {
      UserModel.findByEmail.mockResolvedValue(undefined)

      await expect(UserService.login(credenciais)).rejects.toMatchObject({
        statusCode: 401,
        message: 'Email ou senha incorretos',
      })
      expect(jwt.sign).not.toHaveBeenCalled()
    })
  })

  describe('createUser', () => {
    const dados = { nome: ' Ana Silva ', email: 'ANA@example.test', senha: 'senha-teste', telefone: '(51) 99999-0000' }

    test('cadastra um voluntário com os dados normalizados e o hash da senha', async () => {
      const voluntario = {
        id: 1,
        nome: 'Ana Silva',
        email: 'ana@example.test',
        telefone: '51999990000',
        role: 'voluntario',
      }
      UserModel.findByEmail.mockResolvedValue(undefined)
      bcrypt.hash.mockResolvedValue('hash-simulado')
      UserModel.create.mockResolvedValue(voluntario.id)
      UserModel.findById.mockResolvedValue(voluntario)

      const resultado = await UserService.createUser(dados)

      expect(resultado).toEqual(voluntario)
      expect(UserModel.create).toHaveBeenCalledWith({
        nome: voluntario.nome,
        email: voluntario.email,
        telefone: voluntario.telefone,
        role: 'voluntario',
        senhaHash: 'hash-simulado',
      })
    })

    test('rejeita um e-mail já cadastrado', async () => {
      UserModel.findByEmail.mockResolvedValue({ id: 1 })

      await expect(UserService.createUser(dados)).rejects.toMatchObject({
        statusCode: 409,
        message: 'E-mail já cadastrado',
      })
      expect(UserModel.create).not.toHaveBeenCalled()
    })

    test('não permite cadastrar um administrador no cadastro público', async () => {
      await expect(UserService.createUser({ ...dados, role: 'admin' })).rejects.toMatchObject({
        statusCode: 403,
        message: 'Apenas administradores podem definir a role admin',
      })
      expect(UserModel.create).not.toHaveBeenCalled()
    })
  })
})
