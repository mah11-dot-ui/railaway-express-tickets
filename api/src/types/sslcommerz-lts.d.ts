declare module "sslcommerz-lts" {
  type InitResult = {
    status?: string;
    GatewayPageURL?: string;
    [key: string]: unknown;
  };

  class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, live?: boolean);
    init(data: Record<string, unknown>): Promise<InitResult>;
    validate(data: { val_id: string }): Promise<Record<string, unknown>>;
  }

  export default SSLCommerzPayment;
}
