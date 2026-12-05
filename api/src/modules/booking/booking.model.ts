import { db } from "../../config/db.ts";

/** Approved MVP lifecycle. PENDING_PAYMENT is the "unpaid" state. */
export type BookingStatus = "PENDING_PAYMENT" | "CONFIRMED" | "PAID_UNCONFIRMED";

export interface Ticket {
  passengerName: string;
}

export interface Money {
  amountMinor: number;
  currency: "BDT";
}

export interface Booking {
  _id: string;
  /** String id of the owning user, derived from the session. */
  userId: string;
  trainId: string;
  /** Server-generated correlation id; no payment record exists yet. */
  providerTransactionId: string;
  status: BookingStatus;
  quantity: number;
  tickets: Ticket[];
  totalPaid: Money | null;
  bookingReference: string | null;
  paymentSucceededAt: string | null;
  confirmedAt: string | null;
  refundNotice: { code: "REFUND_48H"; shownAt: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** Fields a Passenger may supply when submitting a booking. */
export type NewBooking = Pick<Booking, "trainId" | "quantity" | "tickets">;

export const bookingCollection = db.collection<Booking>("bookings");
