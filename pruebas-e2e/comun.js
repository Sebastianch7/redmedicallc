const { chromium } = require('playwright')
const fs = require('fs')
// Contraseña temporal de las cuentas demo EN LA COPIA (ver README). Nunca la del proyecto real.
const CLAVE = process.env.CLAVE_COPIA
if (!CLAVE) throw new Error('Falta CLAVE_COPIA (ver pruebas-e2e/README.md)')
fs.mkdirSync(__dirname + '/shots', { recursive: true })
const STAFF = 'http://localhost:5181/', PORTAL = 'http://localhost:5182/', DIR = 'http://localhost:5183/'
async function abrir() {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true })
  const page = await ctx.newPage()
  const errores = []
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()) })
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message))
  page.on('response', async (r) => { if (r.status() >= 400) errores.push(`HTTP ${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120)} ${(await r.text().catch(() => '')).slice(0, 160)}`) })
  page.on('dialog', (d) => { page._dialogos = (page._dialogos || []).concat(d.message()); d.accept() })
  return { browser, ctx, page, errores }
}
async function loginStaff(page, email = 'admin@demo.test') {
  await page.goto(STAFF)
  await page.fill('input[type=email]', email)
  await page.fill('input[type=password]', CLAVE)
  await page.click('#li-btn')
  await page.waitForSelector('.topbar', { timeout: 15000 })
  await cerrarBienvenida(page)
}
async function cerrarBienvenida(page) {
  const b = page.getByRole('button', { name: /Entrar a RedMédica/ })
  await b.waitFor({ timeout: 4000 }).catch(() => {})
  if (await b.isVisible().catch(() => false)) {
    page._saludo = await page.locator('.welcome-greet').innerText().catch(() => '')
    await b.click()
  }
}
const shot = (page, n) => page.screenshot({ path: __dirname + '/shots/' + n + '.png', fullPage: false })
module.exports = { abrir, loginStaff, cerrarBienvenida, shot, STAFF, PORTAL, DIR, CLAVE }
const { execFileSync } = require('child_process')
/** Consulta a la COPIA local (nunca a la base real). Devuelve filas separadas por | */
module.exports.sql = (q) => execFileSync('docker', ['exec', 'supabase_db_restauracion', 'psql', '-U', 'postgres', '-d', 'postgres', '-A', '-t', '-F', '|', '-c', q], { encoding: 'utf8' }).trim()
/** Borra en la COPIA los datos que crean las pruebas (marcados "PRUEBA E2E"). Disparadores apagados: es solo la copia. */
module.exports.limpiarCopia = () => module.exports.sql(`set session_replication_role = replica;
  delete from examen_valores where exam_result_id in (select id from exam_results where name like 'PRUEBA E2E%');
  delete from avisos_paciente where texto like '%PRUEBA E2E%';
  delete from notificaciones_salientes where variables->>'examen' like 'PRUEBA E2E%';
  delete from exam_results where name like 'PRUEBA E2E%';
  delete from diagnosticos where er_visit_id in (select id from er_visits where chief_complaint like 'PRUEBA E2E%');
  delete from er_visits where chief_complaint like 'PRUEBA E2E%';
  delete from appointments where reason like 'PRUEBA E2E%';
  select 'limpio'`)
