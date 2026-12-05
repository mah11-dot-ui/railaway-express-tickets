import { fetchApi } from "@/lib/session"
import { normalizeTrain, type TrainListItem } from "@/lib/trains"

export type BookingDetail = {
  id: string
  trainId: string
  status: string
  quantity: number
  tickets: Array<{ passengerName: string }>
  bookingReference: string | null
  totalPaid: { amountMinor: number; currency: string } | null
  createdAt: string
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/**
 * Server-side read of one booking. The session cookie is forwarded by
 * fetchApi, so the API applies passenger ownership from the session.
 */
export async function loadBooking(
  bookingId: string
): Promise<BookingDetail | null> {
  try {
    const response = await fetchApi(
      `/api/v1/bookings/${encodeURIComponent(bookingId)}`
    )
    if (!response.ok) {
      return null
    }

    const body = await response.json().catch(() => null)
    const value = (body as { booking?: unknown } | null)?.booking
    if (typeof value !== "object" || value === null) {
      return null
    }

    const row = value as Record<string, unknown>
    if (
      !isNonEmptyString(row.id) ||
      !isNonEmptyString(row.trainId) ||
      !isNonEmptyString(row.status) ||
      typeof row.quantity !== "number" ||
      !Array.isArray(row.tickets)
    ) {
      return null
    }

    const tickets = row.tickets.flatMap((ticket): Array<{ passengerName: string }> => {
      if (typeof ticket !== "object" || ticket === null) {
        return []
      }
      const name = (ticket as Record<string, unknown>).passengerName
      return isNonEmptyString(name) ? [{ passengerName: name }] : []
    })

    return {
      id: row.id,
      trainId: row.trainId,
      status: row.status,
      quantity: row.quantity,
      tickets,
      bookingReference:
        typeof row.bookingReference === "string" ? row.bookingReference : null,
      totalPaid:
        typeof row.totalPaid === "object" && row.totalPaid !== null
          ? {
              amountMinor:
                Number((row.totalPaid as Record<string, unknown>).amountMinor) ||
                0,
              currency:
                typeof (row.totalPaid as Record<string, unknown>).currency ===
                "string"
                  ? String((row.totalPaid as Record<string, unknown>).currency)
                  : "BDT",
            }
          : null,
      createdAt: isNonEmptyString(row.createdAt) ? row.createdAt : "",
    }
  } catch {
    return null
  }
}

/** Server-side read of the train attached to a booking. */
export async function loadTrain(trainId: string): Promise<TrainListItem | null> {
  try {
    const response = await fetchApi(
      `/api/v1/trains/${encodeURIComponent(trainId)}`
    )
    if (!response.ok) {
      return null
    }

    const body = await response.json().catch(() => null)
    return normalizeTrain((body as { data?: unknown } | null)?.data)
  } catch {
    return null
  }
}
