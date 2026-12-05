"use client"

import { useState } from "react"
import { AlertCircle, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { startCheckout } from "@/lib/payment"

export function PayNowButton({ bookingId }: { bookingId: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handlePay() {
    if (pending) {
      return
    }

    setPending(true)
    setError(null)
    const result = await startCheckout(bookingId)

    if (!result.ok) {
      setError(result.error)
      setPending(false)
      return
    }

    // Full-page navigation to the provider-hosted checkout.
    window.location.assign(result.redirectUrl)
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <Button
        type="button"
        onClick={handlePay}
        disabled={pending}
        aria-busy={pending}
        className="h-12 w-full rounded-[2px] bg-blue px-7 text-sm font-semibold text-white hover:bg-blue/90 focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Redirecting..." : "Pay now"}
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : null}
      </Button>
      {error ? (
        <p role="alert" className="flex items-start gap-1.5 text-xs text-red-700">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  )
}
