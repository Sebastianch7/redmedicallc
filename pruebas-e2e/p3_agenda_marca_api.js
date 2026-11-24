const { abrir, loginStaff, cerrarBienvenida, shot, sql, limpiarCopia, PORTAL } = require('./comun')
const zlib = require('zlib')
const ok = (c, m, d = '') => console.log((c ? 'OK   ' : 'FALLA') + ' ' + m + (d ? ' — ' + d : ''))
/** PNG 120x40 de un color, generado a mano (sin dependencias). */
function png(r, g, b) {
  const w = 120, h = 40, crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
  const crc = (buf) => { let c = -1; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set([r, g, b], y * (w * 3 + 1) + 1 + x * 3)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
;(async () => {
  limpiarCopia()
  sql(`delete from marcas_clinica; update api_clientes set activa=false where nombre like 'PRUEBA E2E%'`)
  const { browser, page, errores } = await abrir()
  global.__page = page
  const red = []
  page.on('response', async (r) => { if (/marcas_clinica|storage\/v1\/object/.test(r.url()) && r.request().method() !== 'GET') red.push(r.request().method() + ' ' + r.status() + ' ' + (await r.text().catch(() => '')).slice(0, 200)) })
  await loginStaff(page)
  const [prof, profNombre] = sql(`select pr.id, pr.name from professionals pr join profiles p on p.organization_id=pr.organization_id join auth.users u on u.id=p.id where u.email='admin@demo.test' and pr.en_directorio order by pr.name limit 1`).split('|')
  const pacs = sql(`select p.id from patients p join profiles pf on pf.organization_id=p.organization_id join auth.users u on u.id=pf.id where u.email='admin@demo.test' order by p.name limit 2`).split('\n')

  // ---- Agenda: choque de horario → sobrecupo
  const nuevaCita = async (pac, motivo) => {
    await page.getByText('Centro médico', { exact: true }).first().click()
    await page.getByRole('button', { name: '+ Nueva cita' }).click()
    const m = page.locator('.rm-modal')
    await m.locator('select').nth(0).selectOption(prof)
    await m.locator('select').nth(1).selectOption(pac)
    await m.locator('input[type=date]').fill('2026-10-14')
    await m.locator('input[type=time]').fill('15:00')
    await m.getByPlaceholder(/Control, primera consulta/).fill(motivo)
    await m.getByRole('button', { name: /Guardar|Agendar|Crear/ }).last().click()
    await page.waitForTimeout(1500)
  }
  page._dialogos = []
  await nuevaCita(pacs[0], 'PRUEBA E2E cita 1')
  await nuevaCita(pacs[1], 'PRUEBA E2E cita 2')
  const citas = sql(`select reason||':'||coalesce(sobrecupo,false) from appointments where reason like 'PRUEBA E2E cita%' order by reason`).split('\n')
  ok(page._dialogos.some((d) => /ocupado.*sobrecupo/s.test(d)) && citas.join(' ') === 'PRUEBA E2E cita 1:false PRUEBA E2E cita 2:true',
    'Agenda: el choque pregunta y la segunda queda como sobrecupo', citas.join(' ') + ' | diálogo: ' + (page._dialogos[0] || '').replace(/\n/g, ' '))

  // ---- Carga masiva con valores
  const doc = sql(`select document from patients where id='${pacs[0]}'`)
  await page.getByText('Cargar resultados', { exact: true }).first().click()
  await page.locator('.rm-modal textarea').fill([`${doc}\tPRUEBA E2E Perfil\t\t09/10/2026\t\t\tHemoglobina\t14\tg/dL`, `${doc}\tPRUEBA E2E Perfil\t\t09/10/2026\t\t\tPlaquetas\t500\tx10³/µL`].join('\n'))
  await page.getByRole('button', { name: 'Revisar antes de guardar' }).click()
  await page.getByRole('button', { name: /^Guardar/ }).click()
  await page.waitForTimeout(2500)
  const vm = sql(`select string_agg(analito||'='||estado, ' ' order by orden) from examen_valores v join exam_results r on r.id=v.exam_result_id where r.name='PRUEBA E2E Perfil'`)
  ok(/Hemoglobina=/.test(vm) && /Plaquetas=alto/.test(vm), 'Carga masiva: 2 filas → 1 resultado con 2 valores y su estado', vm)

  // ---- Marca de la clínica
  await page.getByRole('button', { name: 'Datos de la clínica' }).click()
  await page.locator('#mc-slug:enabled').waitFor()
  await page.locator('#mc-slug').fill('centro-demo-e2e')
  await page.locator('#mc-color').evaluate((el) => { el.value = '#ffd400'; el.dispatchEvent(new Event('input', { bubbles: true })) })
  ok(await page.getByText(/se oscurece un poco/).isVisible(), 'Marca: un color claro avisa que se oscurece para que se lea')
  await page.locator('input[type=file][accept*="image/png"]').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png(31, 78, 140) })
  await page.waitForSelector('img.mc-logo', { timeout: 10000 })
  await page.getByRole('button', { name: 'Guardar marca' }).click()
  await page.waitForTimeout(1500)
  const marca = sql(`select slug||'|'||color||'|'||(logo_url like 'http%/storage/v1/object/public/marcas/%')||'|'||nombre from marcas_clinica`)
  ok(marca.startsWith('centro-demo-e2e|') && marca.includes('|true|'), 'Marca: guardada con logo en el bucket y nombre tomado de la clínica', marca || 'red: ' + red.join(' || ') + ' toast: ' + (await page.locator('.rm-toast').innerText()))
  const enlace = await page.locator('.note a').first().getAttribute('href')
  await page.keyboard.press('Escape')
  const logoBarra = await page.locator('.topbar img.brand-logo-clinica').isVisible()
  const colorPrimario = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim())
  ok(logoBarra && colorPrimario !== '#ffd400', 'Marca: logo en la barra y color aplicado (oscurecido)', `--primary=${colorPrimario}, enlace portal=${enlace}`)
  await shot(page, '07-marca-staff')

  // ---- Plataforma → API
  await page.getByText('Plataforma', { exact: true }).first().click()
  await page.getByRole('button', { name: 'API', exact: true }).click()
  await page.getByRole('button', { name: '+ Nueva clave' }).click()
  await page.locator('#ak-n').fill('PRUEBA E2E Web de prueba')
  await page.locator('.rm-modal .check-row', { hasText: 'DEMO - Centro Medico' }).locator('input').check()
  await page.getByRole('button', { name: 'Crear clave' }).click()
  const clave = (await page.locator('.rm-modal code').innerText()).trim()
  ok(/^rm_test_[0-9a-f]{48}$/.test(clave), 'Plataforma: clave de prueba creada y mostrada una vez', clave.slice(0, 12) + '…')
  await page.getByRole('button', { name: 'Listo' }).click()
  const API = 'http://127.0.0.1:54321/functions/v1/api-v1'
  const H = { Authorization: 'Bearer ' + clave, 'Content-Type': 'application/json' }
  const disp = await (await fetch(`${API}/profesionales/${prof}/disponibilidad?dias=14`, { headers: H })).json()
  const ini = disp.datos?.[0]?.inicio
  const res = await fetch(`${API}/citas`, { method: 'POST', headers: { ...H, 'Idempotency-Key': 'e2e-' + Date.now() }, body: JSON.stringify({ profesional_id: prof, inicio: ini, motivo: 'PRUEBA E2E API', paciente: { nombre: 'PRUEBA E2E Paciente API', documento: '7.777.777-7', telefono: '+56 9 7777 7777' }, consentimiento_contacto: true }) })
  const cita = await res.json()
  const enAgenda = sql(`select origen||' '||coalesce(notes,'') from appointments where id='${cita.datos?.id}'`)
  ok(res.status === 201 && enAgenda.startsWith('api Reservada por API · PRUEBA E2E Web de prueba'), 'API (copia local): reserva con la clave nueva y queda en la agenda', `${res.status} ${ini} · ${enAgenda}`)
  await page.reload(); await page.waitForSelector('.topbar'); await cerrarBienvenida(page); await page.getByText('Plataforma', { exact: true }).first().click(); await page.getByRole('button', { name: 'API', exact: true }).click()
  await page.waitForSelector('tr:has-text("PRUEBA E2E Web de prueba")', { timeout: 10000 })
  const fila = page.locator('tr', { hasText: 'PRUEBA E2E Web de prueba' }).filter({ has: page.getByRole('button', { name: 'Revocar' }) }).first()
  ok(/1 reservas/.test(await fila.innerText()), 'Plataforma: el panel muestra el uso de la clave', (await fila.innerText()).replace(/\s+/g, ' ').slice(0, 120))
  await fila.getByRole('button', { name: 'Revocar' }).click()
  await page.waitForTimeout(1000)
  const tras = await fetch(`${API}/especialidades`, { headers: H })
  ok(tras.status === 401, 'Plataforma: revocar corta el acceso al instante', 'HTTP ' + tras.status)
  await shot(page, '08-plataforma-api')
  sql(`set session_replication_role = replica; delete from appointments where reason='PRUEBA E2E API'`)
  ok(/Dra\. Marisol/.test(page._saludo || ''), 'Bienvenida: saludo con título y nombre', JSON.stringify(page._saludo))
  // El 23P01 del primer intento de la cita que choca es esperado (la app pregunta y reintenta como sobrecupo).
  const inesperados = errores.filter((e) => !/23P01|appointments_sin_doble_reserva/.test(e)).filter((e, _, a) => !(/^Failed to load resource: .*400/.test(e) && errores.some((x) => /23P01/.test(x)) && a.filter((y) => /^Failed to load resource: .*400/.test(y)).length === 1))
  ok(inesperados.length === 0, 'Sin errores de consola (salvo el 23P01 esperado del choque)', inesperados.join(' | '))
  await browser.close()
})().catch(async (e) => { console.log('FALLA excepción:', e.message.split('\n')[0]); await global.__page?.screenshot({ path: __dirname + '/shots/error-p3.png' }); process.exit(1) })
