import { randomUUID } from "node:crypto";
import { Long, ObjectId } from "mongodb";

import { client } from "../../config/db.ts";
import sslCommerzAdapter from "../../infrastructure/sslcommerz/sslcommerz.adapter.ts";
import bookingRepository, {
  type BookingSettlement,
} from "../booking/booking.repository.ts";
import type { Booking, Money } from "../booking/booking.model.ts";
import trainService from "../train/train.service.ts";
import trainRepository from "../train/train.repository.ts";
import paymentRepository from "./payment.repository.ts";
import { paymentsCollection, type Payment } from "./payment.model.ts";

const loadAllPayments = async () => paymentsCollection.find().toArray();

export type CheckoutInput = {
  bookingId: string;
  name: string;
  email: string;
};

export type CheckoutResult =
  | {
      status: "started";
      redirectUrl: string;
      providerTransactionId: string;
      amount: Money;
    }
  | { status: "not_found" }
  | { status: "not_pending" }
  | { status: "train_not_found" }
  | { status: "upstream_unavailable" };

export type NotificationOutcome = "CONFIRMED" | "PAID_UNCONFIRMED" | "NO_OP";

export type NotificationResult =
  | {
      status: "ok";
      bookingId: string;
      duplicate: boolean;
      outcome: NotificationOutcome;
    }
  | { status: "verification_failed" };

const webOrigin = (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(
  /\/$/,
  ""
);

const startCheckout = async (
  input: CheckoutInput,
  userId: string
): Promise<CheckoutResult> => {
  const booking = await bookingRepository.findBookingById(input.bookingId);
  if (!booking || booking.userId !== userId) {
    return { status: "not_found" };
  }
  if (booking.status !== "PENDING_PAYMENT") {
    return { status: "not_pending" };
  }

  const train = await trainService.loadTrainById(booking.trainId);
  if (!train) {
    return { status: "train_not_found" };
  }

  const amountMinor = train.fare.amountMinor * booking.quantity;
  const amount: Money = { amountMinor, currency: "BDT" };

  // These are provider-required grouping fields; the MVP user record has no
  // phone field, so a neutral placeholder is used rather than inventing one.
  try {
    const result = await sslCommerzAdapter.initiate({
      store_id: process.env.SSLCOMMERZ_STORE_ID ?? "",
      store_passwd: process.env.SSLCOMMERZ_STORE_PASS ?? "",
      productcategory: "general",
      tran_id: booking.providerTransactionId,
      total_amount: (amountMinor / 100).toFixed(2),
      currency: "BDT",
      success_url: `${webOrigin}/api/v1/payments/sslcommerz/callback`,
      fail_url: `${webOrigin}/payments/${booking._id}?result=fail`,
      cancel_url: `${webOrigin}/payments/${booking._id}?result=cancel`,
      ipn_url: `${webOrigin}/api/v1/payments/sslcommerz/ipn`,
      cus_name: input.name,
      cus_email: input.email,
      cus_add1: "Dhaka",
      cus_add2: "Dhaka",
      cus_city: "Dhaka",
      cus_state: "Dhaka",
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      cus_phone: "01700000000",
      shipping_method: "NO",
      num_of_item: booking.quantity,
      product_name: `${train.name} (${train.number})`,
      product_category: "general",
      product_profile: "general",
      value_a: booking._id,
    });

    if (typeof result.GatewayPageURL !== "string" || !result.GatewayPageURL) {
      return { status: "upstream_unavailable" };
    }

    return {
      status: "started",
      redirectUrl: result.GatewayPageURL,
      providerTransactionId: booking.providerTransactionId,
      amount,
    };
  } catch {
    return { status: "upstream_unavailable" };
  }
};

const outcomeOf = (booking: Booking | null): NotificationOutcome => {
  if (booking?.status === "CONFIRMED") return "CONFIRMED";
  if (booking?.status === "PAID_UNCONFIRMED") return "PAID_UNCONFIRMED";
  return "NO_OP";
};

/**
 * Verifies the provider notification server-side, then applies the approved
 * payment-success transaction: payment insert (idempotency lock), guarded
 * capacity increment, and conditional booking settlement all commit together.
 */
const processNotification = async (
  payload: Record<string, unknown>
): Promise<NotificationResult> => {
  const valId = typeof payload.val_id === "string" ? payload.val_id : "";
  const tranId = typeof payload.tran_id === "string" ? payload.tran_id : "";
  if (!valId || !tranId) {
    return { status: "verification_failed" };
  }

  let validation: Record<string, unknown>;
  try {
    validation = await sslCommerzAdapter.validate(valId);
  } catch {
    return { status: "verification_failed" };
  }
  if (
    validation.status !== "VALID" ||
    validation.tran_id !== tranId ||
    (typeof validation.amount !== "string" &&
      typeof validation.amount !== "number")
  ) {
    return { status: "verification_failed" };
  }

  const booking = await bookingRepository.findBookingByTransactionId(tranId);
  if (!booking) {
    // Unknown tran_id: log anomaly, no write.
    return { status: "ok", bookingId: "", duplicate: false, outcome: "NO_OP" };
  }

  const train = await trainService.loadTrainById(booking.trainId);
  if (!train) {
    return { status: "verification_failed" };
  }

  const expectedMinor = train.fare.amountMinor * booking.quantity;
  if (
    Math.round(Number(validation.amount) * 100) !== expectedMinor ||
    validation.currency !== "BDT"
  ) {
    return { status: "verification_failed" };
  }

  const existing = await paymentRepository.findByTransactionId(tranId);
  if (existing) {
    return {
      status: "ok",
      bookingId: booking._id,
      duplicate: true,
      outcome: outcomeOf(booking),
    };
  }

  const session = client.startSession();
  try {
    const outcome = await session.withTransaction(async () => {
      const now = new Date();
      const payment: Payment = {
        _id: new ObjectId(),
        bookingId: new ObjectId(booking._id),
        provider: "SSLCOMMERZ",
        providerTransactionId: tranId,
        providerValidationId: valId,
        status: "SUCCEEDED",
        amount: { amountMinor: Long.fromNumber(expectedMinor), currency: "BDT" },
        receivedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await paymentRepository.insertWithSession(payment, session);

      const updatedTrain = await trainRepository.incrementConfirmedCount(
        booking.trainId,
        booking.quantity,
        session
      );

      const succeededAt = now.toISOString();
      const settlement: BookingSettlement = {
        status: updatedTrain ? "CONFIRMED" : "PAID_UNCONFIRMED",
        totalPaid: { amountMinor: expectedMinor, currency: "BDT" },
        // Format is provisional; AMB-007 leaves the final rule deferred.
        bookingReference: updatedTrain
          ? `REF-${randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`
          : null,
        paymentSucceededAt: succeededAt,
        confirmedAt: updatedTrain ? succeededAt : null,
        refundNotice: updatedTrain
          ? null
          : { code: "REFUND_48H", shownAt: succeededAt },
        updatedAt: succeededAt,
      };

      const settled = await bookingRepository.settleBooking(
        booking._id,
        settlement,
        session
      );
      if (!settled) {
        // Booking already terminal: abort the whole transaction defensively.
        throw new Error("booking_no_longer_pending");
      }

      return updatedTrain ? "CONFIRMED" : "PAID_UNCONFIRMED";
    }, {
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    });

    return { status: "ok", bookingId: booking._id, duplicate: false, outcome };
  } catch (error) {
    const code = (error as { code?: number }).code;
    const message = (error as { message?: string }).message;
    if (code === 11000 || message === "booking_no_longer_pending") {
      // Concurrent/repeated delivery, or a booking that became terminal:
      // defensive no-op with no second side effect.
      const current = await bookingRepository.findBookingById(booking._id);
      return {
        status: "ok",
        bookingId: booking._id,
        duplicate: true,
        outcome: outcomeOf(current),
      };
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

export default {
  loadAllPayments,
  startCheckout,
  processNotification,
};
