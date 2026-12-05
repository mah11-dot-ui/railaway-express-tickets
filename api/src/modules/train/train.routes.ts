import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import trainController from "./train.controller.ts";

export const trainRouter = Router();

// Public train search and detail stay open to everyone.
trainRouter.get("/", trainController.getAllTrains);
trainRouter.get("/:trainId", trainController.getTrainById);

// PERM-007: Operator and Admin create trains. The creator is taken from the
// session and stored with the train.
trainRouter.post(
  "/",
  requireRole("OPERATOR", "ADMIN"),
  trainController.createTrain
);
