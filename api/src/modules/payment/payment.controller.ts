import type { Request, Response } from "express";

import { sendError } from "../../lib/http-error.ts";
import paymentService, { type NotificationResult } from "./payment.service.ts";

const getAllPayments = async (_req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();
  res.json({ data: payments });
};

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const startCheckout = async (req: Request, res: Response) => {
  const body: unknown = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  const { bookingId } = body as Record<string, unknown>;
  if (typeof bookingId !== "string" || !OBJECT_ID_PATTERN.test(bookingId)) {
    sendError(res, 400, "VALIDATION_ERROR", "bookingId must be a 24-character hex id.");
    return;
  }

  const session = res.locals.session as
    | { user?: { id?: unknown; name?: unknown; email?: unknown } }
    | undefined;
  const userId = typeof session?.user?.id === "string" ? session.user.id : null;
  const name = typeof session?.user?.name === "string" ? session.user.name : "";
  const email = typeof session?.user?.email === "string" ? session.user.email : "";
  if (!userId) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const result = await paymentService.startCheckout(
    { bookingId, name, email },
    userId
  );

  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Booking not found.");
    return;
  }
  if (result.status === "not_pending") {
    sendError(res, 409, "BOOKING_NOT_PENDING", "Booking is already in a terminal state.");
    return;
  }
  if (result.status === "train_not_found") {
    sendError(res, 404, "NOT_FOUND", "Train not found.");
    return;
  }
  if (result.status === "upstream_unavailable") {
    sendError(res, 502, "UPSTREAM_UNAVAILABLE", "Checkout could not be started.");
    return;
  }

  res.json({
    checkout: {
      provider: "SSLCOMMERZ",
      providerTransactionId: result.providerTransactionId,
      redirectUrl: result.redirectUrl,
      amount: result.amount,
    },
  });
};

/** Shared provider-notification handling. IPN and callback differ only in the
 * extra client navigation path returned by the callback. */
const respondToNotification = async (
  req: Request,
  res: Response,
  includeResultPath: boolean
) => {
  const body: unknown = req.body;
  const payload =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};

  const result: NotificationResult =
    await paymentService.processNotification(payload);

  if (result.status === "verification_failed") {
    sendError(
      res,
      401,
      "PROVIDER_VERIFICATION_FAILED",
      "Provider notification could not be verified."
    );
    return;
  }

  const response: Record<string, unknown> = {
    received: true,
    duplicate: result.duplicate,
    outcome: result.outcome,
  };
  if (includeResultPath && result.bookingId) {
    response.clientResultPath = `/payments/${result.bookingId}`;
  }
  res.json(response);
};

const handleIpn = (req: Request, res: Response) =>
  respondToNotification(req, res, false);

const handleCallback = (req: Request, res: Response) =>
  respondToNotification(req, res, true);

export default {
  getAllPayments,
  startCheckout,
  handleIpn,
  handleCallback,
};
