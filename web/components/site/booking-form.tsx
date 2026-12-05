"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowRight, Loader2, Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { createBooking, type BookingSubmission } from "@/lib/booking"
import { formatDepartureDate } from "@/lib/train-search"
import { cn } from "@/lib/utils"

type BookingFormProps = {
  trainId: string
  initialQuantity: number
  maxQuantity?: number
  origin: string
  destination: string
  departureDate: string
  accountName: string
}

const MAX_QUANTITY = 100

const inputClasses =
  "mt-2 h-12 w-full border border-navy/20 bg-cloud px-3.5 text-base text-navy outline-none transition-colors placeholder:text-navy/65 focus:border-blue focus:bg-white focus:ring-2 focus:ring-blue/15"
const inputErrorClasses =
  "border-red-400 focus:border-red-500 focus:ring-red-500/10"

function clampQuantity(value: number, max: number) {
  if (!Number.isFinite(value)) {
    return 1
  }

  return Math.min(Math.max(Math.trunc(value), 1), max)
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-navy/65">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function BookingForm({
  trainId,
  initialQuantity,
  maxQuantity,
  origin,
  destination,
  departureDate,
  accountName,
}: BookingFormProps) {
  const router = useRouter()
  const limit = Math.min(Math.max(maxQuantity ?? MAX_QUANTITY, 1), MAX_QUANTITY)
  const initialCount = clampQuantity(initialQuantity, limit)
  const [quantity, setQuantity] = useState(initialCount)
  const [names, setNames] = useState<string[]>(() =>
    Array.from({ length: initialCount }, (_, index) =>
      index === 0 ? accountName.trim() : ""
    )
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function changeQuantity(next: number) {
    const value = clampQuantity(next, limit)
    setQuantity(value)
    setNames((current) => {
      if (value === current.length) {
        return current
      }
      if (value < current.length) {
        return current.slice(0, value)
      }
      return [
        ...current,
        ...Array.from({ length: value - current.length }, () => ""),
      ]
    })
    setFieldErrors({})
    setSaveError(null)
  }

  function changeName(index: number, value: string) {
    setNames((current) =>
      current.map((name, position) => (position === index ? value : name))
    )
    setSaveError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending) {
      return
    }

    const passengerNames = names.map((name) => name.trim())
    const errors: Record<string, string> = {}

    if (!trainId) {
      errors.trainId = "Select a train from the search results first."
    }
    if (quantity < 1 || quantity > limit) {
      errors.quantity = `Choose between 1 and ${limit} ticket${limit === 1 ? "" : "s"}.`
    }
    if (passengerNames.length !== quantity) {
      errors.passengerNames = `Add exactly ${quantity} passenger name${quantity === 1 ? "" : "s"}.`
    }
    passengerNames.forEach((name, index) => {
      if (!name) {
        errors[`passenger-${index + 1}`] = "Enter a passenger name."
      }
    })

    setFieldErrors(errors)

    const firstInvalid = Object.keys(errors)[0]
    if (firstInvalid) {
      setSaveError(null)
      event.currentTarget
        .querySelector<HTMLInputElement>(`[data-field="${firstInvalid}"]`)
        ?.focus()
      return
    }

    const submission: BookingSubmission = { trainId, quantity, passengerNames }

    setSaveError(null)
    setPending(true)
    const result = await createBooking(submission)
    setPending(false)

    if (!result.ok) {
      setSaveError(result.error)
      return
    }

    // UC-006: the saved booking is reviewed on the payment page.
    router.push(`/payments/${result.bookingId}`)
  }

  return (
    <section
      aria-labelledby="booking-form-heading"
      className="mt-8 border border-navy/15 bg-white"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-navy/10 bg-cream px-5 py-3">
        <h2
          id="booking-form-heading"
          className="font-heading text-lg font-semibold text-navy"
        >
          Passenger details
        </h2>
        <p className="text-xs text-navy/70">
          {pending ? "Saving booking..." : "Not saved yet"}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-5 md:p-7">
        <dl className="grid gap-px bg-navy/10 sm:grid-cols-3">
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Route</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {origin || "Any station"} → {destination || "Any station"}
            </dd>
          </div>
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Departure</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {formatDepartureDate(departureDate) || "Not set"}
            </dd>
          </div>
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Seats left</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {maxQuantity ?? "—"}
              <span className="ml-1 font-sans text-xs font-normal text-navy/60">
                advisory
              </span>
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-xs break-all text-navy/60">
          Selected train ID: <span className="font-mono">{trainId}</span>
        </p>

        <div className="mt-7 grid gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Field
            id="quantity"
            label="Ticket quantity"
            hint={`Choose 1 to ${limit} tickets. Seat availability is checked again before confirmation.`}
            error={fieldErrors.quantity}
          >
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeQuantity(quantity - 1)}
                disabled={quantity <= 1}
                aria-label="Remove one ticket"
                className="grid size-12 shrink-0 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:pointer-events-none disabled:opacity-40"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <input
                id="quantity"
                name="quantity"
                data-field="quantity"
                type="number"
                min={1}
                max={limit}
                step={1}
                inputMode="numeric"
                value={quantity}
                onChange={(event) =>
                  changeQuantity(Number.parseInt(event.target.value, 10))
                }
                aria-invalid={Boolean(fieldErrors.quantity)}
                aria-describedby={
                  fieldErrors.quantity ? "quantity-error" : "quantity-hint"
                }
                className={cn(
                  inputClasses,
                  "mt-0 h-12 w-16 [appearance:textfield] text-center [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                  fieldErrors.quantity && inputErrorClasses
                )}
              />
              <button
                type="button"
                onClick={() => changeQuantity(quantity + 1)}
                disabled={quantity >= limit}
                aria-label="Add one ticket"
                className="grid size-12 shrink-0 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:pointer-events-none disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          </Field>

          <div>
            <p className="text-sm font-medium text-navy">Passenger names</p>
            <p className="mt-1 text-xs text-navy/65">
              One name for each ticket, exactly as it should appear on the
              ticket.
            </p>

            {fieldErrors.passengerNames ? (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {fieldErrors.passengerNames}
              </p>
            ) : null}

            <div className="mt-3 space-y-4">
              {names.map((name, index) => {
                const fieldId = `passenger-${index + 1}`
                const error = fieldErrors[fieldId]

                return (
                  <Field
                    key={fieldId}
                    id={fieldId}
                    label={
                      index === 0
                        ? "Passenger 1 (you)"
                        : `Passenger ${index + 1}`
                    }
                    hint={
                      index === 0
                        ? "Pre-filled from your account. Edit it if needed."
                        : undefined
                    }
                    error={error}
                  >
                    <input
                      id={fieldId}
                      name="passengerNames"
                      data-field={fieldId}
                      type="text"
                      autoComplete={index === 0 ? "name" : "off"}
                      maxLength={80}
                      placeholder="Full name"
                      value={name}
                      onChange={(event) =>
                        changeName(index, event.target.value)
                      }
                      aria-invalid={Boolean(error)}
                      aria-describedby={
                        error
                          ? `${fieldId}-error`
                          : index === 0
                            ? `${fieldId}-hint`
                            : undefined
                      }
                      className={cn(inputClasses, error && inputErrorClasses)}
                    />
                  </Field>
                )
              })}
            </div>
          </div>
        </div>

        {saveError ? (
          <div
            role="alert"
            aria-live="polite"
            className="mt-7 flex gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Booking could not be saved</p>
              <p className="mt-1">{saveError}</p>
            </div>
          </div>
        ) : null}

        <div className="mt-7 flex flex-col gap-3 border-t border-navy/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-navy/65">
            Saving creates a pending booking. Payment comes next.
          </p>
          <Button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="h-12 w-full rounded-[2px] bg-blue px-7 text-sm font-semibold text-white hover:bg-blue/90 focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Saving booking..." : "Save booking"}
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="size-4" aria-hidden="true" />}
          </Button>
        </div>
      </form>
    </section>
  )
}
