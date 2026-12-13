// src/components/ClientCard.tsx
import { useState, type KeyboardEvent } from 'react'
import { Button } from './Button'
import { ConfirmPanel } from './ConfirmPanel'
import { LoadError } from './LoadError'
import type { ClientHistory } from '../services/clients-repository'
import type { Client } from '../types/client'
import { formatCount } from '../utils/format'
import { formatPhone } from '../utils/format-phone'

export type ClientActions = {
  onSelect?: (client: Client) => void
  onGiveAccess: (client: Client) => void
  historyOf: (client: Client) => Promise<ClientHistory>
  onDelete: (client: Client) => Promise<void>
}

type ClientCardProps = {
  client: Client
  actions: ClientActions
  isSelected?: boolean
}

export function ClientCard({ client, actions, isSelected = false }: ClientCardProps) {
  const selectClient = () => actions.onSelect?.(client)

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectClient()
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`Ver historial de ${client.name}`}
      onClick={selectClient}
      onKeyDown={handleKeyDown}
      className={`flex cursor-pointer flex-col gap-space-sm rounded-xl border-2 p-space-md transition-colors ${
        isSelected
          ? 'border-primary bg-surface-container-low'
          : 'border-outline-variant bg-surface-container-lowest hover:border-primary/60'
      }`}
    >
      <div className="flex items-start justify-between gap-space-sm">
        <h3 className="text-headline-sm text-on-surface">{client.name}</h3>
        <span className="text-body-small text-primary">Ver historial</span>
      </div>

      <p className="text-on-surface">{formatPhone(client.phone)}</p>
      <p className="text-on-surface-variant">
        {client.hasAppAccess ? 'Tiene acceso a la app' : 'Sin acceso a la app'}
      </p>

      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="flex flex-col gap-space-sm"
      >
        {client.hasAppAccess ? (
          <Button icon="password" onClick={() => actions.onGiveAccess(client)} className="sm:self-start">
            Cambiar NIP
          </Button>
        ) : (
          <Button
            variant="primary"
            icon="key"
            onClick={() => actions.onGiveAccess(client)}
            className="sm:self-start"
          >
            Dar acceso a la app
          </Button>
        )}
        <DeleteClient client={client} actions={actions} />
      </div>
    </article>
  )
}

type Deletion =
  | { step: 'idle' }
  | { step: 'counting' }
  | { step: 'confirming'; history: ClientHistory }
  | { step: 'deleting' }
  | { step: 'failed'; error: unknown }

function DeleteClient({ client, actions }: ClientCardProps) {
  const [deletion, setDeletion] = useState<Deletion>({ step: 'idle' })

  const countHistory = () => {
    setDeletion({ step: 'counting' })
    actions.historyOf(client).then(
      (history) => setDeletion({ step: 'confirming', history }),
      (error: unknown) => setDeletion({ step: 'failed', error }),
    )
  }

  const deleteClient = () => {
    setDeletion({ step: 'deleting' })
    actions.onDelete(client).catch((error: unknown) => setDeletion({ step: 'failed', error }))
  }

  switch (deletion.step) {
    case 'idle':
      return (
        <Button variant="subtleDanger" icon="person_remove" onClick={countHistory} className="sm:self-start">
          Borrar cliente
        </Button>
      )
    case 'counting':
      return <p className="text-on-surface-variant">Contando sus citas y pedidos…</p>
    case 'confirming':
      return (
        <ConfirmPanel
          question={`¿Borrar a ${client.name}?`}
          detail={deletionDetail(client, deletion.history)}
          confirmLabel="Borrar cliente"
          keepLabel="Conservar cliente"
          onConfirm={deleteClient}
          onKeep={() => setDeletion({ step: 'idle' })}
        />
      )
    case 'deleting':
      return <p className="text-on-surface-variant">Borrando a {client.name}…</p>
    case 'failed':
      return <LoadError error={deletion.error} onRetry={countHistory} />
  }
}

function deletionDetail(client: Client, { appointments, orders }: ClientHistory): string {
  const history = `${formatCount(appointments, 'cita', 'citas')} y ${formatCount(orders, 'pedido', 'pedidos')}`
  const appAccess = client.hasAppAccess ? ', y su acceso a la app' : ''
  return `Se borrarán ${client.name}, ${history} a su nombre${appAccess}. No se puede deshacer.`
}