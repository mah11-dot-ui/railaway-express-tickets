import type { Metadata } from "next"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = {
  title: {
    default: "Dashboard — Railway Express",
    template: "%s — Railway Express",
  },
  description: "Staff dashboard for Railway Express.",
}

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // UC-014: the staff console is for Operator and Admin accounts only.
  const user = await requireRole(["OPERATOR", "ADMIN"])

  return <DashboardShell user={user}>{children}</DashboardShell>
}
