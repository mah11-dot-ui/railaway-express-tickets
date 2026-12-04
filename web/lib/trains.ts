export type TrainListItem = {
  id: string
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  timezone: string
  fareMinor: number
  currency: string
  capacity: number
  confirmedCount: number
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/**
 * Maps one `GET /api/v1/trains` row into the shape the dashboard renders.
 * Rows that do not match the approved train contract are dropped.
 */
export function normalizeTrain(value: unknown): TrainListItem | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const row = value as Record<string, unknown>
  const {
    _id,
    name,
    number,
    origin,
    destination,
    departureTime,
    arrivalTime,
    timezone,
    fare,
    capacity,
    confirmedCount,
  } = row

  if (
    !isNonEmptyString(_id) ||
    !isNonEmptyString(name) ||
    !isNonEmptyString(number) ||
    !isNonEmptyString(origin) ||
    !isNonEmptyString(destination) ||
    !isNonEmptyString(departureTime) ||
    !isNonEmptyString(arrivalTime) ||
    typeof fare !== "object" ||
    fare === null
  ) {
    return null
  }

  const { amountMinor, currency } = fare as Record<string, unknown>
  if (
    typeof amountMinor !== "number" ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0 ||
    typeof currency !== "string"
  ) {
    return null
  }

  return {
    id: _id,
    name,
    number,
    origin,
    destination,
    departureTime,
    arrivalTime,
    timezone: isNonEmptyString(timezone) ? timezone : "Asia/Dhaka",
    fareMinor: amountMinor,
    currency,
    capacity: typeof capacity === "number" ? capacity : 100,
    confirmedCount:
      typeof confirmedCount === "number" && confirmedCount >= 0
        ? confirmedCount
        : 0,
  }
}

/** Renders minor units as `BDT 850.50`. */
export function formatFare(amountMinor: number, currency = "BDT") {
  return `${currency} ${(amountMinor / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
