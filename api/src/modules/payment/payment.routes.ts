import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

// Technical record read: no passenger endpoint exists in the approved API,
// so this is restricted to staff rather than left public.
paymentRouter.get("/", requireRole("OPERATOR", "ADMIN"), paymentController.getAllPayments);

// Passenger checkout. The booking owner comes from the session; the provider
// redirect URL is returned for the client to follow.
paymentRouter.post(
  "/checkout",
  requireRole("PASSENGER"),
  paymentController.startCheckout
);

// Provider-facing notifications: verified by SSLCommerz validation server-side,
// never by a user session.
paymentRouter.post("/sslcommerz/ipn", paymentController.handleIpn);
paymentRouter.post("/sslcommerz/callback", paymentController.handleCallback);
