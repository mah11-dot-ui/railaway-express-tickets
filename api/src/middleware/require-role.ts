import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { auth } from "../lib/auth.ts";
import { sendError } from "../lib/http-error.ts";
import { isRole, type Role } from "../lib/roles.ts";

/**
 * Resolves the Better Auth session from the request cookies and allows the
 * request only when the persisted (server-owned) role is one of `allowed`.
 *
 * Never reads a role from headers, body, or query parameters.
 */
export function requireRole(...allowed: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session?.user) {
        sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
        return;
      }

      const role = (session.user as { role?: unknown }).role;
      if (!isRole(role) || !allowed.includes(role)) {
        sendError(
          res,
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action."
        );
        return;
      }

      res.locals.session = session;
      next();
    } catch (error) {
      next(error);
    }
  };
}
