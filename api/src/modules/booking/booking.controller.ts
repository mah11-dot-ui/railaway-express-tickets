import type { Request, Response } from "express";

import { sendError } from "../../lib/http-error.ts";
import { isStaffRole } from "../../lib/roles.ts";
import bookingService from "./booking.service.ts";
import type { Booking, NewBooking } from "./booking.model.ts";

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;
const ALLOWED_FIELDS = ["trainId", "quantity", "passengerNames"] as const;
const MAX_NAME_LENGTH = 100;

type ValidationResult =
  | { ok: true; value: NewBooking }
  | { ok: false; message: string };

function validateSubmission(body: Record<string, unknown>): ValidationResult {
  // Strict body: server-owned fields such as status, userId and
  // bookingReference can never be supplied by a client.
  const unknownField = Object.keys(body).find(
    (key) => !(ALLOWED_FIELDS as readonly string[]).includes(key)
  );
  if (unknownField) {
    return { ok: false, message: `Unknown field: ${unknownField}.` };
  }

  if (
    typeof body.trainId !== "string" ||
    !OBJECT_ID_PATTERN.test(body.trainId)
  ) {
    return { ok: false, message: "trainId must be a 24-character hex id." };
  }

  if (
    typeof body.quantity !== "number" ||
    !Number.isInteger(body.quantity) ||
    body.quantity < 1 ||
    body.quantity > 100
  ) {
    return { ok: false, message: "quantity must be an integer between 1 and 100." };
  }

  if (!Array.isArray(body.passengerNames)) {
    return { ok: false, message: "passengerNames must be an array." };
  }
  if (
    body.passengerNames.length < 1 ||
    body.passengerNames.length > 100
  ) {
    return { ok: false, message: "passengerNames must contain 1 to 100 names." };
  }

  const names: string[] = [];
  for (const value of body.passengerNames) {
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.trim().length > MAX_NAME_LENGTH
    ) {
      return {
        ok: false,
        message: `Each passenger name must be non-empty and at most ${MAX_NAME_LENGTH} characters.`,
      };
    }
    names.push(value.trim());
  }

  // BINV-005: one name per ticket.
  if (names.length !== body.quantity) {
    return {
      ok: false,
      message: "Passenger name count must equal ticket quantity.",
    };
  }

  return {
    ok: true,
    value: {
      trainId: body.trainId,
      quantity: body.quantity,
      tickets: names.map((passengerName) => ({ passengerName })),
    },
  };
}

function toBookingResponse(booking: Booking) {
  return {
    id: booking._id,
    userId: booking.userId,
    trainId: booking.trainId,
    status: booking.status,
    quantity: booking.quantity,
    tickets: booking.tickets,
    bookingReference: booking.bookingReference,
    totalPaid: booking.totalPaid,
    paymentSucceededAt: booking.paymentSucceededAt,
    confirmedAt: booking.confirmedAt,
    refundNotice: booking.refundNotice,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

const createBooking = async (req: Request, res: Response) => {
  const body: unknown = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  const validated = validateSubmission(body as Record<string, unknown>);
  if (!validated.ok) {
    sendError(res, 400, "VALIDATION_ERROR", validated.message);
    return;
  }

  // Ownership comes from the verified session set by requireRole, never from
  // the request body.
  const session = res.locals.session as
    | { user?: { id?: unknown } }
    | undefined;
  const userId = typeof session?.user?.id === "string" ? session.user.id : null;
  if (!userId) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const result = await bookingService.createBooking(validated.value, userId);

  if (result.status === "train_not_found") {
    sendError(res, 404, "NOT_FOUND", "Train not found.");
    return;
  }

  if (result.status === "quantity_exceeds_availability") {
    sendError(
      res,
      409,
      "QUANTITY_EXCEEDS_AVAILABILITY",
      "Quantity exceeds the remaining seats available."
    );
    return;
  }

  // No checkout object yet: checkout initiation is added with the payment
  // step. The booking itself is already persisted as PENDING_PAYMENT.
  // `bookingId` is returned explicitly so the client can use it directly.
  res.status(201).json({
    bookingId: result.booking._id,
    booking: toBookingResponse(result.booking),
  });
};

const getBooking = async (req: Request, res: Response) => {
  const bookingId = req.params.bookingId;
  if (typeof bookingId !== "string" || !OBJECT_ID_PATTERN.test(bookingId)) {
    sendError(res, 400, "INVALID_REQUEST", "Invalid booking id.");
    return;
  }

  // Ownership and staff status come from the verified session only.
  const session = res.locals.session as
    | { user?: { id?: unknown; role?: unknown } }
    | undefined;
  const userId = typeof session?.user?.id === "string" ? session.user.id : null;
  if (!userId) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const result = await bookingService.getBooking(bookingId, {
    userId,
    isStaff: isStaffRole(session?.user?.role),
  });

  if (result.status === "not_found") {
    // 404 for another passenger's booking so its existence is not exposed.
    sendError(res, 404, "NOT_FOUND", "Booking not found.");
    return;
  }

  res.json({ booking: toBookingResponse(result.booking) });
};

export default {
  createBooking,
  getBooking,
};
