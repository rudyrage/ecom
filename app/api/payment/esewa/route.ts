import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateEsewaSignature } from "@/lib/payment";

export async function POST(req: NextRequest) {
    try {
        const { orderId } = await req.json();

        if (!orderId) {
            return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        // Esewa configuration
        const merchantCode = process.env.ESEWA_MERCHANT_CODE || "EPAYTEST";
        const secretKey = process.env.ESEWA_SECRET_KEY || "8gBm/:&EnhH.1/q";
        // Use request origin for dynamic URL handling (works in production/preview/localhost)
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
        const successUrl = process.env.ESEWA_SUCCESS_URL || `${appUrl}/api/payment/callback/esewa`;
        const failureUrl = process.env.ESEWA_FAILURE_URL || `${appUrl}/checkout/failed?reason=esewa_failed`;
        const esewaUrl = process.env.ESEWA_FORM_URL || "https://rc-epay.esewa.com.np/api/epay/main/v2/form";

        // Amount formatting (must be string)
        const totalAmount = order.total.toString();
        const transactionUuid = order.id;
        const productCode = merchantCode;

        // Generate signature
        const signature = generateEsewaSignature(
            totalAmount,
            transactionUuid,
            productCode,
            secretKey
        );

        const paymentData = {
            amount: totalAmount,
            failure_url: failureUrl,
            product_delivery_charge: "0",
            product_service_charge: "0",
            product_code: productCode,
            signature: signature,
            signed_field_names: "total_amount,transaction_uuid,product_code",
            success_url: successUrl,
            tax_amount: "0",
            total_amount: totalAmount,
            transaction_uuid: transactionUuid,
        };

        return NextResponse.json({
            url: esewaUrl,
            paymentData,
        });
    } catch (error) {
        console.error("Esewa initiation error:", error);
        return NextResponse.json(
            { error: "Failed to initiate payment" },
            { status: 500 }
        );
    }
}
