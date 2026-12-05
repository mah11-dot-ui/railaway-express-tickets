import type { ClientSession } from "mongodb";

import {
  bookingCollection,
  type Booking,
  type Money,
} from "./booking.model.ts";
import { trainCollection, type Train } from "../train/train.model.ts";

/**
 * Reads only the authoritative counter fields needed for the advisory
 * quantity check at submission. No reservation or decrement happens here.
 */
const findTrainCapacity = async (
  trainId: string
): Promise<Pick<Train, "capacity" | "confirmedCount"> | null> => {
  return trainCollection.findOne(
    { _id: trainId },
    { projection: { capacity: 1, confirmedCount: 1 } }
  );
};

const insertBooking = async (booking: Booking): Promise<Booking> => {
  await bookingCollection.insertOne(booking);
  return booking;
};

const findBookingById = async (bookingId: string): Promise<Booking | null> => {
  return bookingCollection.findOne({ _id: bookingId });
};

const findBookingByTransactionId = async (
  providerTransactionId: string
): Promise<Booking | null> => {
  return bookingCollection.findOne({ providerTransactionId });
};

export type BookingSettlement = {
  status: "CONFIRMED" | "PAID_UNCONFIRMED";
  totalPaid: Money;
  bookingReference: string | null;
  paymentSucceededAt: string;
  confirmedAt: string | null;
  refundNotice: { code: "REFUND_48H"; shownAt: string } | null;
  updatedAt: string;
};

/** Conditional terminal update; fails if the booking is no longer pending. */
const settleBooking = async (
  bookingId: string,
  settlement: BookingSettlement,
  session: ClientSession
): Promise<Booking | null> => {
  return bookingCollection.findOneAndUpdate(
    { _id: bookingId, status: "PENDING_PAYMENT" },
    { $set: settlement },
    { session, returnDocument: "after" }
  );
};

export default {
  findTrainCapacity,
  insertBooking,
  findBookingById,
  findBookingByTransactionId,
  settleBooking,
};
