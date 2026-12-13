// src/utils/client-history.ts
import type { Appointment } from '../types/appointment'
import type { Client } from '../types/client'
import type { Order } from './order'

function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function normalizeTenDigits(phone: string | null | undefined): string | null {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  return digits.length >= 10 ? digits.slice(-10) : null
}

export function belongsToClient(
  client: Client,
  record: { clientName: string; whatsapp?: string },
): boolean {
  const clientPhone = normalizeTenDigits(client.phone)
  const recordPhone = normalizeTenDigits(record.whatsapp)

  if (clientPhone !== null && recordPhone !== null) {
    return clientPhone === recordPhone
  }

  return normalizeName(client.name) === normalizeName(record.clientName)
}

export function ordersForClient(client: Client, allOrders: Order[]): Order[] {
  return allOrders
    .filter((order) => belongsToClient(client, order))
    .sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate))
}

export function appointmentsForClient(
  client: Client,
  allAppointments: Appointment[],
): Appointment[] {
  return allAppointments
    .filter((appointment) => belongsToClient(client, appointment))
    .sort((a, b) => {
      const byDate = String(b.date).localeCompare(String(a.date))
      return byDate !== 0 ? byDate : b.time.localeCompare(a.time)
    })
}