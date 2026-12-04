import type { Metadata } from "next"

import { DashboardComingSoon } from "@/components/dashboard/coming-soon"

export const metadata: Metadata = {
  title: "Bookings",
}

export default function BookingsPage() {
  return (
    <DashboardComingSoon
      kicker="Operations"
      title="Bookings"
      description="Review every booking across the system. Staff visibility is read-only; bookings are never edited, cancelled, or refunded here."
      points={[
        "See all bookings with booking reference, train, passengers, and total paid.",
        "Filter and sort by the fields allowed by the API contract.",
        "No in-app cancellation, refund, or manual booking changes.",
      ]}
    />
  )
}
