import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import bookingController from "./booking.controller.ts";

export const bookingRouter = Router();

// PERM-004 / BINV-018: only an authenticated Passenger may submit a booking.
// Staff cannot create bookings, and guests are rejected before any write.
bookingRouter.post("/", requireRole("PASSENGER"), bookingController.createBooking);
