jest.mock('../../src/models/eventModel', () => ({ findById: jest.fn() }))
jest.mock('../../src/models/userModel', () => ({ findById: jest.fn() }))
jest.mock('../../src/models/eventVolunteerModel', () => ({
  findByEventAndUser: jest.fn(),
  countByEventId: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
}))

const EventModel = require('../../src/models/eventModel')
const UserModel = require('../../src/models/userModel')
const EventVolunteerModel = require('../../src/models/eventVolunteerModel')
const EventVolunteerService = require('../../src/services/eventVolunteerService')

describe('EventVolunteerService', () => {
  const evento = { id: 1, status: 'agendado', limite_voluntarios: 2 }
  const voluntario = { userId: 2, role: 'voluntario' }
  const inscricao = { evento_id: evento.id, usuario_id: voluntario.userId, inscrito_em: '2026-12-15 08:00:00' }

  beforeEach(() => {
    jest.resetAllMocks()
    EventModel.findById.mockResolvedValue(evento)
    UserModel.findById.mockResolvedValue({ id: voluntario.userId })
    EventVolunteerModel.findByEventAndUser.mockResolvedValue(undefined)
    EventVolunteerModel.countByEventId.mockResolvedValue(1)
  })

  describe('registerVolunteer', () => {
    test('inscreve o voluntário em um evento com vagas livres', async () => {
      EventVolunteerModel.findByEventAndUser.mockResolvedValueOnce(undefined).mockResolvedValueOnce(inscricao)
      EventVolunteerModel.create.mockResolvedValue(true)

      const resultado = await EventVolunteerService.registerVolunteer(evento.id, voluntario)

      expect(resultado).toEqual(inscricao)
      expect(EventVolunteerModel.create).toHaveBeenCalledWith(evento.id, voluntario.userId)
    })

    test('não permite inscrição em evento finalizado', async () => {
      EventModel.findById.mockResolvedValue({ ...evento, status: 'finalizado' })

      await expect(EventVolunteerService.registerVolunteer(evento.id, voluntario)).rejects.toMatchObject({
        statusCode: 409,
        message: 'Não é possível se inscrever em um evento finalizado',
      })
      expect(EventVolunteerModel.create).not.toHaveBeenCalled()
    })

    test('não permite repetir uma inscrição existente', async () => {
      EventVolunteerModel.findByEventAndUser.mockResolvedValue(inscricao)

      await expect(EventVolunteerService.registerVolunteer(evento.id, voluntario)).rejects.toMatchObject({
        statusCode: 409,
        message: 'Usuário já está inscrito neste evento',
      })
      expect(EventVolunteerModel.create).not.toHaveBeenCalled()
    })

    test('não permite inscrição quando o evento está lotado', async () => {
      EventVolunteerModel.countByEventId.mockResolvedValue(evento.limite_voluntarios)

      await expect(EventVolunteerService.registerVolunteer(evento.id, voluntario)).rejects.toMatchObject({
        statusCode: 409,
        message: 'O limite de voluntários para este evento foi atingido',
      })
      expect(EventVolunteerModel.create).not.toHaveBeenCalled()
    })

    test.each([
      ['Usuário já está inscrito neste evento', { code: 'P2002' }],
      [
        'O limite de voluntários para este evento foi atingido',
        { code: 'P2039', meta: { driverAdapterError: { cause: { state: '45000' } } } },
      ],
    ])('retorna conflito quando o banco rejeita a inscrição: %s', async (mensagem, erro) => {
      EventVolunteerModel.create.mockRejectedValue(erro)

      await expect(EventVolunteerService.registerVolunteer(evento.id, voluntario)).rejects.toMatchObject({
        statusCode: 409,
        message: mensagem,
      })
    })
  })

  describe('cancelVolunteer', () => {
    test('cancela a inscrição do usuário autenticado', async () => {
      EventVolunteerModel.delete.mockResolvedValue(true)

      const resultado = await EventVolunteerService.cancelVolunteer(evento.id, voluntario)

      expect(resultado).toBe(true)
      expect(EventVolunteerModel.delete).toHaveBeenCalledWith(evento.id, voluntario.userId)
    })

    test('informa que a inscrição não existe quando nada é removido', async () => {
      EventVolunteerModel.delete.mockResolvedValue(false)

      await expect(EventVolunteerService.cancelVolunteer(evento.id, voluntario)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Inscrição não encontrada',
      })
    })
  })
})
