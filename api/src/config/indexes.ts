import { bookingCollection } from "../modules/booking/booking.model.ts";
import { paymentsCollection } from "../modules/payment/payment.model.ts";

/**
 * Builds the application indexes required by INDEX_STRATEGY.md before traffic.
 * Auth collections are left untouched (the Better Auth adapter owns them).
 */
export async function ensureApplicationIndexes() {
  await bookingCollection.createIndex({ providerTransactionId: 1 }, { unique: true });
  await bookingCollection.createIndex(
    { bookingReference: 1 },
    {
      unique: true,
      partialFilterExpression: { bookingReference: { $type: "string" } },
    }
  );
  await bookingCollection.createIndex({ userId: 1, createdAt: -1 });
  await paymentsCollection.createIndex(
    { providerTransactionId: 1 },
    { unique: true }
  );
}
