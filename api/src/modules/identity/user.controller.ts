import type { Request, Response } from "express";

import { sendError } from "../../lib/http-error.ts";
import userService from "./user.service.ts";

const listUsers = async (_req: Request, res: Response) => {
  const users = await userService.listUsers();
  res.json({ data: users });
};

const changeRole = async (req: Request, res: Response) => {
  const userId = req.params.userId;
  if (typeof userId !== "string") {
    sendError(res, 400, "INVALID_REQUEST", "Invalid user id.");
    return;
  }

  const result = await userService.changeRole(userId, req.body?.role);

  if (result.status === "invalid_role") {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Role must be PASSENGER, OPERATOR, or ADMIN."
    );
    return;
  }

  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "User not found.");
    return;
  }

  res.json({ data: result.user });
};

export default {
  listUsers,
  changeRole,
};
