export type BookingSubmission = {
  trainId: string
  quantity: number
  passengerNames: string[]
}

export type CreateBookingResult =
  | { ok: true; bookingId: string; status: string }
  | { ok: false; error: string }

function submitErrorMessage(status: number, body: unknown) {
  const error = (body as { error?: { message?: string } } | null)?.error

  if (status === 401) {
    return "Your session expired. Sign in again, then try saving the booking."
  }
  if (status === 409) {
    return error?.message ?? "Not enough seats are left for this booking."
  }
  return error?.message ?? "The booking could not be saved. Please try again."
}

/**
 * Saves a pending (unpaid) booking through the same-origin /api proxy, which
 * forwards the Better Auth session cookie to the API. The server derives the
 * owner from that session; no user id is ever sent from the client.
 */
export async function createBooking(
  submission: BookingSubmission
): Promise<CreateBookingResult> {
  try {
    const response = await fetch("/api/v1/bookings", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(submission),
    })
    const body = await response.json().catch(() => null)

    if (!response.ok) {
      return { ok: false, error: submitErrorMessage(response.status, body) }
    }

    const bookingId = (body as { bookingId?: unknown } | null)?.bookingId
    const status = (body as { booking?: { status?: unknown } } | null)?.booking
      ?.status

    if (typeof bookingId !== "string" || bookingId.length === 0) {
      return {
        ok: false,
        error: "The booking was saved but no booking id was returned.",
      }
    }

    return {
      ok: true,
      bookingId,
      status: typeof status === "string" ? status : "PENDING_PAYMENT",
    }
  } catch {
    return {
      ok: false,
      error: "Could not reach the API. Check that it is running, then try again.",
    }
  }
}
