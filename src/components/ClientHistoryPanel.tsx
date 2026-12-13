// src/components/ClientHistoryPanel.tsx
import { useState } from 'react'
import { Button } from './Button'
import { LoadError } from './LoadError'
import { OrderEditForm } from './OrderEditForm'
import type { Appointment } from '../types/appointment'
import type { Client } from '../types/client'
import { appointmentsForClient, ordersForClient } from '../utils/client-history'
import { formatPhone } from '../utils/format-phone'
import { isActive, type Order } from '../utils/order'
import { STATUS_LABELS } from '../utils/order-labels'

type ClientHistoryPanelProps = {
  client: Client
  orders: Order[] | undefined
  ordersError: unknown
  onRetryOrders: () => void
  appointments: Appointment[] | undefined
  appointmentsError: unknown
  onRetryAppointments: () => void
  onSaveOrder: (updated: Order) => Promise<void>
  onClose: () => void
}

export function ClientHistoryPanel({
  client,
  orders,
  ordersError,
  onRetryOrders,
  appointments,
  appointmentsError,
  onRetryAppointments,
  onSaveOrder,
  onClose,
}: ClientHistoryPanelProps) {
  const [editingTicket, setEditingTicket] = useState<string>()

  const clientOrders = orders !== undefined ? ordersForClient(client, orders) : undefined
  const clientAppointments =
    appointments !== undefined ? appointmentsForClient(client, appointments) : undefined

  return (
    <section
      aria-label={`Historial de ${client.name}`}
      className="flex flex-col gap-space-lg rounded-xl border-2 border-primary bg-surface-container-lowest p-space-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-space-sm border-b border-outline-variant pb-space-sm">
        <div>
          <h2 className="text-headline-sm text-on-surface">{client.name}</h2>
          <p className="text-body-medium text-on-surface-variant">{formatPhone(client.phone)}</p>
        </div>
        <Button icon="close" onClick={onClose}>
          Cerrar historial
        </Button>
      </div>

      {/* Sección de Pedidos */}
      <div className="flex flex-col gap-space-sm">
        <h3 className="text-title-medium text-on-surface">
          Historial de pedidos {clientOrders !== undefined ? `(${clientOrders.length})` : ''}
        </h3>

        {ordersError !== undefined ? (
          <LoadError error={ordersError} onRetry={onRetryOrders} />
        ) : clientOrders === undefined ? (
          <p className="text-on-surface-variant">Cargando pedidos del cliente…</p>
        ) : clientOrders.length === 0 ? (
          <p className="text-on-surface-variant">Este cliente aún no tiene pedidos registrados.</p>
        ) : (
          <ul className="flex flex-col gap-space-sm">
            {clientOrders.map((order) => {
              const isEditingThis = editingTicket === order.ticket
              return (
                <li
                  key={order.ticket}
                  className="flex flex-col gap-space-xs rounded-lg border border-outline-variant p-space-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-space-sm">
                    <div className="flex flex-col gap-1">
                      <p className="text-title-small text-on-surface">
                        Ticket #{order.ticket} — {STATUS_LABELS[order.status]}
                      </p>
                      <p className="text-body-medium text-on-surface">{order.work}</p>
                      <p className="text-body-small text-on-surface-variant">
                        Entrega: {order.deliveryDate} · Precio: ${order.finalPriceMxn.toFixed(2)} MXN
                      </p>
                    </div>

                    {isActive(order) && (
                      <Button
                        icon={isEditingThis ? 'close' : 'edit'}
                        onClick={() =>
                          setEditingTicket(isEditingThis ? undefined : order.ticket)
                        }
                      >
                        {isEditingThis ? 'Cerrar edición' : 'Editar pedido'}
                      </Button>
                    )}
                  </div>

                  {isEditingThis && (
                    <OrderEditForm
                      order={order}
                      onSave={async (updated) => {
                        await onSaveOrder(updated)
                        setEditingTicket(undefined)
                      }}
                      onSaved={() => setEditingTicket(undefined)}
                      onCancel={() => setEditingTicket(undefined)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Sección de Citas */}
      <div className="flex flex-col gap-space-sm">
        <h3 className="text-title-medium text-on-surface">
          Historial de citas {clientAppointments !== undefined ? `(${clientAppointments.length})` : ''}
        </h3>

        {appointmentsError !== undefined ? (
          <LoadError error={appointmentsError} onRetry={onRetryAppointments} />
        ) : clientAppointments === undefined ? (
          <p className="text-on-surface-variant">Cargando citas del cliente…</p>
        ) : clientAppointments.length === 0 ? (
          <p className="text-on-surface-variant">Este cliente no tiene citas registradas.</p>
        ) : (
          <ul className="flex flex-col gap-space-sm">
            {clientAppointments.map((appointment) => (
              <li
                key={`${appointment.date}-${appointment.time}-${appointment.ticket}`}
                className="flex flex-col gap-1 rounded-lg border border-outline-variant p-space-sm"
              >
                <p className="text-title-small text-on-surface">
                  {String(appointment.date)} a las {appointment.time} · Ticket #{appointment.ticket}
                </p>
                <p className="text-body-medium text-on-surface">
                  Servicios: {appointment.quote.services.join(', ') || 'Sin especificar'}
                </p>
                <p className="text-body-small text-on-surface-variant">
                  Cotización preliminar: ${appointment.quote.preliminaryTotalMxn.toFixed(2)} MXN
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}