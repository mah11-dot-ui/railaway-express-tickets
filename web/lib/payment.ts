export type CheckoutResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; error: string }

function checkoutErrorMessage(status: number, body: unknown) {
  const error = (body as { error?: { message?: string } } | null)?.error

  if (status === 401) {
    return "Your session expired. Sign in again, then try paying."
  }
  if (status === 409) {
    return error?.message ?? "This booking cannot be paid for anymore."
  }
  if (status === 502) {
    return error?.message ?? "Checkout could not be started. Try again shortly."
  }
  return error?.message ?? "Checkout could not be started. Please try again."
}

/** Starts SSLCommerz hosted checkout for one saved booking. */
export async function startCheckout(bookingId: string): Promise<CheckoutResult> {
  try {
    const response = await fetch("/api/v1/payments/checkout", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ bookingId }),
    })
    const body = await response.json().catch(() => null)

    if (!response.ok) {
      return { ok: false, error: checkoutErrorMessage(response.status, body) }
    }

    const redirectUrl = (body as { checkout?: { redirectUrl?: unknown } } | null)
      ?.checkout?.redirectUrl
    if (typeof redirectUrl !== "string" || !redirectUrl) {
      return { ok: false, error: "The payment gateway did not return a URL." }
    }

    return { ok: true, redirectUrl }
  } catch {
    return {
      ok: false,
      error: "Could not reach the API. Check that it is running, then try again.",
    }
  }
}
