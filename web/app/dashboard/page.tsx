import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, ShieldAlert, Ticket, TrainFront, Users } from "lucide-react"

import { getServerSession } from "@/lib/session"
import type { Role } from "@/lib/users"

export const metadata: Metadata = {
  title: "Overview",
}

const cards: {
  href: string
  title: string
  description: string
  status: string
  icon: typeof Ticket
  roles: Role[]
}[] = [
  {
    href: "/dashboard/bookings",
    title: "Bookings",
    description:
      "Browse every booking in the system. Staff can review booking data without changing it.",
    status: "Page coming later",
    icon: Ticket,
    roles: ["OPERATOR", "ADMIN"],
  },
  {
    href: "/dashboard/trains",
    title: "Trains",
    description:
      "Create trains and update schedules and fares. Capacity stays fixed at 100.",
    status: "Page coming later",
    icon: TrainFront,
    roles: ["OPERATOR", "ADMIN"],
  },
  {
    href: "/dashboard/users",
    title: "Users & roles",
    description:
      "Review accounts and switch a user between Passenger, Operator, and Admin.",
    status: "Available now",
    icon: Users,
    roles: ["ADMIN"],
  },
]

export default async function DashboardPage() {
  const user = await getServerSession()
  const visibleCards = cards.filter((card) =>
    user ? card.roles.includes(user.role) : false
  )

  return (
    <div className="mx-auto max-w-6xl">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.18em] text-navy/70 uppercase">
          Staff console
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.035em] text-navy md:text-4xl">
          Dashboard
        </h1>
        <p className="mt-3 text-sm leading-6 text-navy/65">
          Manage the railway from one place. Each area is being filled in one at
          a time, and you only see the areas your role can open.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleCards.map((card) => {
          const Icon = card.icon

          return (
            <Link
              key={card.href}
              href={card.href}
              className="group flex flex-col border border-navy/10 bg-white p-5 transition-colors hover:border-navy/25 hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center bg-navy text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="size-4 text-navy/45 transition-colors group-hover:text-navy/70"
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-5 font-heading text-lg font-semibold text-navy">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-navy/65">
                {card.description}
              </p>
              <span className="mt-4 text-[0.65rem] font-semibold tracking-[0.14em] text-blue uppercase">
                {card.status}
              </span>
            </Link>
          )
        })}
      </div>

      <div className="mt-8 flex items-start gap-3 border border-navy/15 bg-cream/60 p-4 text-sm text-navy/80">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">Staff access is controlled by role.</p>
          <p className="mt-1 text-navy/70">
            Operators can open Bookings and Trains. Users &amp; roles is limited
            to Admins. Passenger accounts cannot open the staff console.
          </p>
        </div>
      </div>
    </div>
  )
}
