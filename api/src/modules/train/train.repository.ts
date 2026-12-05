import type { ClientSession } from "mongodb";

import { trainCollection, type Train } from "./train.model.ts";

/**
 * The only write that increments confirmedCount. The guard is part of the
 * update filter, so a stale read can never overbook a train (BINV-002).
 */
const incrementConfirmedCount = async (
  trainId: string,
  quantity: number,
  session: ClientSession
): Promise<Train | null> => {
  return trainCollection.findOneAndUpdate(
    {
      _id: trainId,
      $expr: {
        $lte: [{ $add: ["$confirmedCount", quantity] }, "$capacity"],
      },
    },
    { $inc: { confirmedCount: quantity } },
    { session, returnDocument: "after" }
  );
};

export default {
  incrementConfirmedCount,
};
