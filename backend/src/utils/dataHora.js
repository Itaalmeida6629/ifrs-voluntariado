/**
 * Converte o texto em Date, preservando o horário quando não há fuso informado.
 *
 * @param {string} texto - Data e hora informadas.
 * @returns {Date|null} Data convertida ou null se o texto for inválido.
 */
function converterDataHora(texto) {
  if (typeof texto !== 'string') {
    return null
  }

  const textoNormalizado = texto.trim().replace(' ', 'T')
  const textoSemFuso = textoNormalizado.replace(/(?:Z|[+-]\d{2}:?\d{2})$/i, '')
  const dataEmUtc = new Date(`${textoSemFuso}Z`)

  // A comparação com o texto rejeita datas que o JavaScript ajusta, como 31/11.
  if (
    textoSemFuso.length < 10 ||
    Number.isNaN(dataEmUtc.getTime()) ||
    !dataEmUtc.toISOString().startsWith(textoSemFuso)
  ) {
    return null
  }

  const data = textoSemFuso === textoNormalizado ? dataEmUtc : new Date(textoNormalizado)
  return Number.isNaN(data.getTime()) ? null : data
}

/**
 * Formata uma data no padrão YYYY-MM-DD HH:mm:ss usado pela API.
 *
 * @param {Date} data - Data a formatar.
 * @returns {string} Data e horário formatados.
 */
function formatarDataHora(data) {
  return data.toISOString().slice(0, 19).replace('T', ' ')
}

module.exports = { converterDataHora, formatarDataHora }
