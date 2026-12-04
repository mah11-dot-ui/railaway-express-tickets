import { Construction } from "lucide-react"

import { DashboardPageHeader } from "./page-header"

export function DashboardComingSoon({
  kicker,
  title,
  description,
  points,
}: {
  kicker: string
  title: string
  description: string
  points: string[]
}) {
  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader
        kicker={kicker}
        title={title}
        description={description}
      />

      <div className="mt-8 border border-dashed border-navy/25 bg-white p-8 md:p-12">
        <span className="grid size-12 place-items-center bg-cream text-navy">
          <Construction className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-heading text-xl font-semibold text-navy">
          This page is next.
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-navy/65">
          The shell and navigation are in place. The screen above will be built
          in a later pass.
        </p>
        <ul className="mt-5 space-y-2 text-sm text-navy/70">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1.5 shrink-0 bg-blue"
              />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
