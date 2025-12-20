import crypto from "crypto";

export const generateEsewaSignature = (
    totalAmount: string,
    transactionUuid: string,
    productCode: string,
    secretKey: string
) => {
    const signatureString = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
    const hmac = crypto.createHmac("sha256", secretKey);
    hmac.update(signatureString);
    return hmac.digest("base64");
};

export const generateKhaltiPayload = (
    returnUrl: string,
    websiteUrl: string,
    amount: number, // in paisa (wait, Khalti new API uses paisa or Rs? API v2 usually uses Paisa)
    purchaseOrderId: string,
    purchaseOrderName: string,
    customerInfo?: {
        name: string;
        email: string;
        phone: string;
    }
) => {
    return {
        return_url: returnUrl,
        website_url: websiteUrl,
        amount, // Paisa
        purchase_order_id: purchaseOrderId,
        purchase_order_name: purchaseOrderName,
        customer_info: customerInfo,
    };
};
