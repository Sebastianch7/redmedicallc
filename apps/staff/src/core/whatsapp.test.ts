import { describe, expect, it, vi } from 'vitest'

vi.mock('./supabase', () => ({ sb: {} }))

import { errorWhatsappLegible, waPhone } from './whatsapp'

describe('waPhone', () => {
  it('Venezuela: el formato local con 0 pasa a 58', () => {
    expect(waPhone('0412-1234567', '58')).toBe('584121234567')
  })
  it('Colombia: un celular de 10 dígitos lleva 57, no 58', () => {
    expect(waPhone('316 864 2973', '57')).toBe('573168642973')
  })
  it('si ya trae el indicativo no lo repite', () => {
    expect(waPhone('+57 316 864 2973', '57')).toBe('573168642973')
  })
  it('sin país cargado se comporta como antes (58)', () => {
    expect(waPhone('04121234567')).toBe('584121234567')
  })
  it('un número extranjero guardado con + no recibe el indicativo de la clínica', () => {
    expect(waPhone('+1 305 555 1234', '57')).toBe('13055551234')
  })
  it('vacío devuelve vacío', () => {
    expect(waPhone(null, '57')).toBe('')
  })
})

describe('errorWhatsappLegible', () => {
  it('traduce el bloqueo de la cuenta', () => {
    expect(errorWhatsappLegible('API access blocked.')).toMatch(/bloqueó la cuenta/)
  })
  it('un error desconocido no muestra el texto técnico', () => {
    expect(errorWhatsappLegible('(#100) Invalid parameter')).toBe('WhatsApp no aceptó el envío. Mandalo a mano.')
  })
})
