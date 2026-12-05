import type { ClientSession } from "mongodb";

import { paymentsCollection, type Payment } from "./payment.model.ts";

const findByTransactionId = async (
  providerTransactionId: string
): Promise<Payment | null> => {
  return paymentsCollection.findOne({ providerTransactionId });
};

/**
 * Unique providerTransactionId is the idempotency lock. A duplicate-key
 * failure aborts the whole transaction and becomes a no-op.
 */
const insertWithSession = async (
  payment: Payment,
  session: ClientSession
): Promise<void> => {
  await paymentsCollection.insertOne(payment, { session });
};

export default {
  findByTransactionId,
  insertWithSession,
};
