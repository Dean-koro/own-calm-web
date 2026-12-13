// src/components/ClientsListContainer.tsx
import { useState } from 'react'
import { Button } from './Button'
import { useQuery } from '../hooks/useQuery'
import type { AgendaRepository } from '../services/agenda-repository'
import type { ClientsRepository } from '../services/clients-repository'
import type { OrdersRepository } from '../services/orders-repository'
import type { Client } from '../types/client'
import type { CalendarDate } from '../utils/calendar-date'
import type { Order } from '../utils/order'
import { ClientCard, type ClientActions } from './ClientCard'
import { ClientHistoryPanel } from './ClientHistoryPanel'
import { FinishedNotice } from './FinishedNotice'
import { LoadError } from './LoadError'

// Ajusta estas dos constantes usando tu helper de src/utils/calendar-date.ts si CalendarDate es branded
const HISTORY_START = '2020-01-01' as CalendarDate
const HISTORY_END = '2099-12-31' as CalendarDate

type ClientsListContainerProps = {
  repository: ClientsRepository
  ordersRepository: OrdersRepository
  agendaRepository: AgendaRepository
  onAdd: () => void
  onGiveAccess: (client: Client) => void
}

export function ClientsListContainer({
  repository,
  ordersRepository,
  agendaRepository,
  onAdd,
  onGiveAccess,
}: ClientsListContainerProps) {
  const { data: clients, error, reload } = useQuery('clients', () => repository.clients())
  const {
    data: orders,
    error: ordersError,
    reload: reloadOrders,
  } = useQuery('clients-screen-orders', () => ordersRepository.orders())
  const {
    data: appointments,
    error: appointmentsError,
    reload: reloadAppointments,
  } = useQuery('clients-screen-appointments', () =>
    agendaRepository.appointmentsBetween(HISTORY_START, HISTORY_END),
  )

  const [notice, setNotice] = useState<string>()
  const [selectedClient, setSelectedClient] = useState<Client>()

  const actions: ClientActions = {
    onSelect: (client) => setSelectedClient(client),
    onGiveAccess,
    historyOf: (client) => repository.history(client.id),
    onDelete: async (client) => {
      await repository.remove(client.id)
      if (selectedClient?.id === client.id) setSelectedClient(undefined)
      setNotice(`${client.name} se borró.`)
      reload()
    },
  }

  const handleSaveOrder = async (updated: Order) => {
    await ordersRepository.updateActiveOrder(updated)
    setNotice(`Pedido #${updated.ticket} actualizado.`)
    reloadOrders()
  }

  return (
    <div className="mt-space-lg flex flex-col gap-space-lg">
      <Button variant="primary" icon="person_add" onClick={onAdd} className="sm:self-start">
        Dar de alta cliente
      </Button>

      <FinishedNotice notice={notice} />

      {selectedClient !== undefined && (
        <ClientHistoryPanel
          client={selectedClient}
          orders={orders}
          ordersError={ordersError}
          onRetryOrders={reloadOrders}
          appointments={appointments}
          appointmentsError={appointmentsError}
          onRetryAppointments={reloadAppointments}
          onSaveOrder={handleSaveOrder}
          onClose={() => setSelectedClient(undefined)}
        />
      )}

      {error !== undefined ? (
        <LoadError error={error} onRetry={reload} />
      ) : clients === undefined ? (
        <p className="text-on-surface-variant">Cargando los clientes…</p>
      ) : (
        <ClientList
          clients={alphabetical(clients)}
          actions={actions}
          selectedClientId={selectedClient?.id}
        />
      )}
    </div>
  )
}

function alphabetical(clients: Client[]): Client[] {
  return [...clients].sort((first, second) => first.name.localeCompare(second.name, 'es-MX'))
}

type ClientListProps = {
  clients: Client[]
  actions: ClientActions
  selectedClientId: string | undefined
}

function ClientList({ clients, actions, selectedClientId }: ClientListProps) {
  if (clients.length === 0) return <p className="text-on-surface-variant">No hay clientes.</p>

  return (
    <ul aria-label="Clientes" className="grid gap-space-md md:grid-cols-2">
      {clients.map((client) => (
        <li key={client.id}>
          <ClientCard
            client={client}
            actions={actions}
            isSelected={client.id === selectedClientId}
          />
        </li>
      ))}
    </ul>
  )
}