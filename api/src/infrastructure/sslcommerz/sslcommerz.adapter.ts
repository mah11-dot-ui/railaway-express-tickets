import "dotenv/config";
import SSLCommerzPayment from "sslcommerz-lts";

const storeId = process.env.SSLCOMMERZ_STORE_ID ?? "";
const storePassword = process.env.SSLCOMMERZ_STORE_PASS ?? "";
const isLive = process.env.SSLCOMMERZ_STORE_IS_LIVE === "true";

const newGateway = () => new SSLCommerzPayment(storeId, storePassword, isLive);

/** Starts hosted checkout. Provider SDK calls stay inside this adapter. */
const initiate = async (data: Record<string, unknown>) => {
  return newGateway().init(data);
};

/**
 * Server-to-server verification with the provider's validation API. Using
 * `val_id` is authoritative: a forged notification cannot supply a valid one.
 */
const validate = async (valId: string) => {
  return newGateway().validate({ val_id: valId });
};

export default {
  initiate,
  validate,
  isLive,
};
