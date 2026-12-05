import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";

import bookingRepository from "./booking.repository.ts";
import type { Booking, NewBooking } from "./booking.model.ts";

export type CreateBookingResult =
  | { status: "created"; booking: Booking }
  | { status: "train_not_found" }
  | { status: "quantity_exceeds_availability" };

const createBooking = async (
  input: NewBooking,
  userId: string
): Promise<CreateBookingResult> => {
  // BINV-003: quantity is checked against displayed remaining seats. The
  // check is advisory under BINV-006 and reserves absolutely nothing.
  const train = await bookingRepository.findTrainCapacity(input.trainId);
  if (!train) {
    return { status: "train_not_found" };
  }

  const remainingSeats = train.capacity - train.confirmedCount;
  if (input.quantity > remainingSeats) {
    return { status: "quantity_exceeds_availability" };
  }

  // PENDING_PAYMENT is the approved unpaid state (AC-UC-005-05): no booking
  // reference, no payment record, no confirmed-count change, no email.
  // Checkout initiation is deliberately not part of this step.
  const now = new Date().toISOString();
  const booking: Booking = {
    _id: new ObjectId().toHexString(),
    userId,
    trainId: input.trainId,
    providerTransactionId: `txn_${randomUUID()}`,
    status: "PENDING_PAYMENT",
    quantity: input.quantity,
    tickets: input.tickets,
    totalPaid: null,
    bookingReference: null,
    paymentSucceededAt: null,
    confirmedAt: null,
    refundNotice: null,
    createdAt: now,
    updatedAt: now,
  };

  await bookingRepository.insertBooking(booking);
  return { status: "created", booking };
};

export default {
  createBooking,
};
