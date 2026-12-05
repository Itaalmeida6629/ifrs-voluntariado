import process from 'node:process'
import { Builder, By, until } from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import chromedriver from 'chromedriver'

const baseUrl = 'http://localhost:5173'
const tempoLimite = 10_000

async function testarLogin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Configure ADMIN_EMAIL e ADMIN_PASSWORD no .env do backend')
  }

  const servicoChrome = new chrome.ServiceBuilder(chromedriver.path)
  const driver = await new Builder().forBrowser('chrome').setChromeService(servicoChrome).build()

  try {
    await driver.get(`${baseUrl}/login`)
    const botaoEntrar = await driver.wait(until.elementLocated(By.css('form button[type="submit"]')), tempoLimite)

    await botaoEntrar.click()
    const mensagemErro = await driver.wait(until.elementLocated(By.css('.mensagem-erro')), tempoLimite)
    await driver.wait(until.elementTextIs(mensagemErro, 'Informe email e senha'), tempoLimite)
    console.log('Campos vazios: mensagem de validação exibida')

    await driver.findElement(By.name('email')).sendKeys(ADMIN_EMAIL)
    await driver.findElement(By.name('senha')).sendKeys(ADMIN_PASSWORD)
    await botaoEntrar.click()

    await driver.wait(until.urlMatches(/\/(dashboard|events)$/), tempoLimite, 'O login não abriu uma página protegida')
    const linkDashboard = await driver.wait(until.elementLocated(By.linkText('Dashboard')), tempoLimite)
    await linkDashboard.click()

    const mensagemSucesso = await driver.wait(until.elementLocated(By.css('main .mensagem-sucesso')), tempoLimite)
    await driver.wait(until.elementTextIs(mensagemSucesso, 'Sessão autenticada com sucesso.'), tempoLimite)
    console.log('Login válido: sessão confirmada no Dashboard')
  } finally {
    await driver.quit()
  }
}

testarLogin().catch((erro) => {
  console.error('Falha no teste de login:', erro.message)
  process.exitCode = 1
})
