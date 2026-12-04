jest.mock('../../src/models/eventModel', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
}))

const EventModel = require('../../src/models/eventModel')
const EventService = require('../../src/services/eventService')

describe('EventService', () => {
  const dados = {
    titulo: 'Campanha de doação',
    local: 'Campus',
    data_inicio: '2026-12-20 08:00:00',
    data_fim: '2026-12-20 12:00:00',
  }
  const evento = { ...dados, id: 1, descricao: null, limite_voluntarios: 20, status: 'agendado' }

  beforeEach(() => {
    jest.resetAllMocks()
  })

  describe('createEvent', () => {
    test('cadastra o evento com o horário informado e os valores padrão', async () => {
      EventModel.create.mockResolvedValue(evento.id)
      EventModel.findById.mockResolvedValue(evento)

      const resultado = await EventService.createEvent(dados)

      expect(resultado).toEqual(evento)
      expect(EventModel.create).toHaveBeenCalledWith({
        titulo: dados.titulo,
        descricao: null,
        local: dados.local,
        dataInicio: new Date('2026-12-20T08:00:00Z'),
        dataFim: new Date('2026-12-20T12:00:00Z'),
        limiteVoluntarios: 20,
        status: 'agendado',
      })
    })

    test.each([
      ['A data de término deve ser posterior à data de início', { data_fim: '2026-12-20 07:00:00' }],
      ['A data de início inválida', { data_inicio: '2026-11-31 08:00:00' }],
      ['O limite de voluntários deve ser um número inteiro maior que zero', { limite_voluntarios: 0 }],
    ])('rejeita o cadastro com a mensagem "%s"', async (mensagem, dadosInvalidos) => {
      await expect(EventService.createEvent({ ...dados, ...dadosInvalidos })).rejects.toMatchObject({
        statusCode: 400,
        message: mensagem,
      })
      expect(EventModel.create).not.toHaveBeenCalled()
    })
  })

  describe('updateEvent', () => {
    test('permite alterar somente a data de fim', async () => {
      const atualizacao = { data_fim: '2026-12-20 13:00:00' }
      const eventoAtualizado = { ...evento, ...atualizacao }
      EventModel.findById.mockResolvedValueOnce(evento).mockResolvedValueOnce(eventoAtualizado)
      EventModel.update.mockResolvedValue(true)

      const resultado = await EventService.updateEvent(evento.id, atualizacao)

      expect(resultado).toEqual(eventoAtualizado)
      expect(EventModel.update).toHaveBeenCalledWith(evento.id, { dataFim: new Date('2026-12-20T13:00:00Z') })
    })

    test('rejeita a nova data de início se ela for posterior ao fim já cadastrado', async () => {
      EventModel.findById.mockResolvedValue(evento)

      await expect(EventService.updateEvent(evento.id, { data_inicio: '2026-12-20 13:00:00' })).rejects.toMatchObject({
        statusCode: 400,
        message: 'A data de término deve ser posterior à data de início',
      })
      expect(EventModel.update).not.toHaveBeenCalled()
    })
  })
})
