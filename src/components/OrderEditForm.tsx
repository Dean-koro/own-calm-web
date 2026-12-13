// src/components/OrderEditForm.tsx
import { useState, type FormEvent } from 'react'
import { useActionFailure } from '../hooks/useActionFailure'
import { ActionError } from './ActionError'
import { Button } from './Button'
import {
  EDITABLE_STATUSES,
  isActive,
  type Order,
  type OrderStatus,
} from '../utils/order'
import { STATUS_LABELS } from '../utils/order-labels'

type OrderEditFormProps = {
  order: Order
  onSave: (updated: Order) => Promise<void>
  onSaved: () => void
  onCancel: () => void
  allowStatusChange?: boolean
}

export function OrderEditForm({
  order,
  onSave,
  onSaved,
  onCancel,
  allowStatusChange = false,
}: OrderEditFormProps) {
  const [work, setWork] = useState(order.work)
  const [priceInput, setPriceInput] = useState(String(order.finalPriceMxn))
  const [deliveryDate, setDeliveryDate] = useState(order.deliveryDate)
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [validationError, setValidationError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)
  const { failure, attempt, clearFailure } = useActionFailure()

  if (!isActive(order)) return null

  const activeStatuses: OrderStatus[] = EDITABLE_STATUSES ?? [
    'received',
    'inProgress',
    'ready',
    'onTheWay',
  ]

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError(undefined)
    clearFailure()

    const trimmedWork = work.trim()
    const parsedPrice = Number(priceInput)

    if (trimmedWork.length === 0) {
      setValidationError('Escribe el trabajo o arreglo del pedido.')
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setValidationError('Ingresa un precio válido mayor o igual a 0.')
      return
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) {
      setValidationError('Selecciona una fecha de entrega válida.')
      return
    }

    setIsSaving(true)
    await attempt(async () => {
      await onSave({
        ...order,
        work: trimmedWork,
        finalPriceMxn: parsedPrice,
        deliveryDate,
        status: allowStatusChange ? status : order.status,
      })
      onSaved()
    })
    setIsSaving(false)
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Editar pedido ${order.ticket}`}
      className="flex flex-col gap-4 rounded-[22px] bg-surface-container-lowest p-6 shadow-card"
    >
      <h3 className="text-title-md font-extrabold text-on-surface">
        Editar datos del pedido
      </h3>

      <label className="flex flex-col gap-1.5 text-body-md font-semibold text-on-surface">
        <span>Trabajo / arreglo</span>
        <textarea
          rows={3}
          value={work}
          onChange={(e) => setWork(e.target.value)}
          disabled={isSaving}
          required
          className="rounded-xl border border-outline bg-surface px-3.5 py-2.5 text-body-lg font-normal text-on-surface"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-body-md font-semibold text-on-surface">
          <span>Total en el taller (MXN)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            disabled={isSaving}
            required
            className="rounded-xl border border-outline bg-surface px-3.5 py-2.5 text-body-lg font-normal tabular-nums text-on-surface"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-body-md font-semibold text-on-surface">
          <span>Fecha de entrega</span>
          <input
            type="date"
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            disabled={isSaving}
            required
            className="rounded-xl border border-outline bg-surface px-3.5 py-2.5 text-body-lg font-normal tabular-nums text-on-surface"
          />
        </label>
      </div>

      {allowStatusChange && (
        <label className="flex flex-col gap-1.5 text-body-md font-semibold text-on-surface">
          <span>Estado del pedido</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            disabled={isSaving}
            className="rounded-xl border border-outline bg-surface px-3.5 py-2.5 text-body-lg font-normal text-on-surface"
          >
            {activeStatuses.map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </label>
      )}

      {validationError !== undefined && (
        <p role="alert" className="text-body-md font-semibold text-error">
          {validationError}
        </p>
      )}

      <ActionError failure={failure} />

      <div className="flex flex-wrap gap-2.5">
        <Button
          type="submit"
          variant="primary"
          icon="check"
          disabled={isSaving}
          className="flex-[1_1_auto]"
        >
          {isSaving ? 'Guardando…' : 'Guardar cambios'}
        </Button>
        <Button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="flex-[1_1_auto]"
        >
          Cancelar
        </Button>
      </div>
    </form>
  )
}