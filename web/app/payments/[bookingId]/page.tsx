import type { ReactNode } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Clock3 } from "lucide-react"

import { Navbar } from "@/components/site/navbar"
import { PayNowButton } from "@/components/site/pay-now-button"
import { authPathWithReturn } from "@/lib/auth-redirect"
import { loadBooking, loadTrain } from "@/lib/booking-data"
import { getServerSession } from "@/lib/session"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Review payment",
}

type PaymentsPageProps = {
  params: Promise<{ bookingId: string }>
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-xs text-navy/60">{label}</dt>
      <dd className="mt-1 font-heading text-base font-semibold text-navy">
        {children}
      </dd>
    </div>
  )
}

export default async function PaymentsPage({ params }: PaymentsPageProps) {
  const { bookingId } = await params
  const user = await getServerSession()

  if (!user) {
    redirect(authPathWithReturn("/sign-in", `/payments/${bookingId}`))
  }
  if (user.role !== "PASSENGER") {
    redirect("/")
  }

  const booking = await loadBooking(bookingId)

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-4xl px-5 pt-10 md:px-8 md:pt-14">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-sm font-medium text-navy/70 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to search results
          </Link>

          <h1 className="mt-6 font-heading text-3xl font-semibold tracking-[-0.035em] text-navy md:text-4xl">
            Review your booking
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-navy/65">
            Check the details below before paying. Your seats are not held and
            nothing is charged yet.
          </p>

          {!booking ? (
            <div
              role="alert"
              className="mt-8 border border-navy/15 bg-white px-5 py-6 text-sm text-navy/70"
            >
              This booking is not available. It may not exist or may belong to
              another account.
            </div>
          ) : (
            <BookingReview booking={booking} />
          )}
        </div>
      </main>
    </>
  )
}

async function BookingReview({
  booking,
}: {
  booking: NonNullable<Awaited<ReturnType<typeof loadBooking>>>
}) {
  const train = await loadTrain(booking.trainId)
  const isPending = booking.status === "PENDING_PAYMENT"
  const fareMinor = train?.fareMinor ?? 0
  const totalMinor = fareMinor * booking.quantity

  return (
    <section
      aria-labelledby="payment-review-heading"
      className="mt-8 border border-navy/15 bg-white"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-navy/10 bg-cream px-5 py-3">
        <h2
          id="payment-review-heading"
          className="font-heading text-lg font-semibold text-navy"
        >
          Booking summary
        </h2>
        <span className="inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
          <Clock3 className="size-3.5" aria-hidden="true" />
          {isPending ? "Pending payment" : booking.status}
        </span>
      </div>

      <div className="p-5 md:p-7">
        <p className="text-xs text-navy/60">Booking ID</p>
        <p className="mt-1 break-all font-mono text-sm font-semibold text-navy">
          {booking.id}
        </p>

        <dl className="mt-6 grid gap-px bg-navy/10 sm:grid-cols-2">
          <Detail label="Train">
            {train ? `${train.name} (${train.number})` : "Unavailable"}
          </Detail>
          <Detail label="Route">
            {train ? `${train.origin} → ${train.destination}` : "—"}
          </Detail>
          <Detail label="Departure">
            {train ? `${train.departureTime} (${train.timezone})` : "—"}
          </Detail>
          <Detail label="Arrival">{train?.arrivalTime ?? "—"}</Detail>
          <Detail label="Tickets">{booking.quantity}</Detail>
          <Detail label="Fare per ticket">
            {train ? formatFare(train.fareMinor, train.currency) : "—"}
          </Detail>
        </dl>

        <div className="mt-7">
          <p className="text-sm font-medium text-navy">Passenger names</p>
          <ul className="mt-2 space-y-1 text-sm text-navy/80">
            {booking.tickets.map((ticket, index) => (
              <li key={`${booking.id}-${index}`}>
                {index + 1}. {ticket.passengerName}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7 flex items-baseline justify-between border-t border-navy/10 pt-5">
          <p className="text-sm font-medium text-navy">Estimated total</p>
          <p className="font-heading text-2xl font-semibold text-navy">
            {train ? formatFare(totalMinor, train.currency) : "—"}
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-3 border-t border-navy/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-xs text-navy/65">
            {isPending
              ? "Pay now to continue to SSLCommerz. No seats are held until payment succeeds."
              : `This booking is ${booking.status}. No further payment is needed.`}
          </p>
          {isPending ? <PayNowButton bookingId={booking.id} /> : null}
        </div>
      </div>
    </section>
  )
}
