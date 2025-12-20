import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { generateEsewaSignature } from "@/lib/payment";

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const data = searchParams.get("data");

        if (!data) {
            return NextResponse.redirect(new URL("/checkout/failed?reason=no_data", req.url));
        }

        // Decode base64 data
        const decodedData = JSON.parse(Buffer.from(data, "base64").toString("utf-8"));
        console.log("Esewa Callback Data:", decodedData);

        const {
            status,
            signature,
            transaction_code,
            total_amount,
            transaction_uuid,
            product_code,
            signed_field_names,
        } = decodedData;

        if (status !== "COMPLETE") {
            return NextResponse.redirect(new URL(`/checkout/failed?reason=${status}`, req.url));
        }

        // Verify signature
        // The signature generation logic for response might be slightly different or same. 
        // Usually it is: signed_field_names=transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names
        // And we sign the values in that order.
        // Let's assume standard HMAC verification.

        // Construct the string to map input fields
        // eSewa documentation says:
        // The signature is generated using the field names in 'signed_field_names'.
        // Example: signature=total_amount,transaction_uuid,product_code
        // Wait, the documentation says "The response will contain... signature... signed_field_names".
        // We should reconstruct the message from signed_field_names and verify.

        const message = signed_field_names
            .split(",")
            .map((field: string) => `${field}=${decodedData[field]}`)
            .join(",");

        const secretKey = process.env.ESEWA_SECRET_KEY || "8gBm/:&EnhH.1/q";
        const hmac = crypto.createHmac("sha256", secretKey);
        hmac.update(message);
        const generatedSignature = hmac.digest("base64");

        if (generatedSignature !== signature) {
            console.error("Signature mismatch", { generatedSignature, signature });
            return NextResponse.redirect(new URL("/checkout/failed?reason=invalid_signature", req.url));
        }

        // Update order status
        await prisma.order.update({
            where: { id: transaction_uuid },
            data: {
                paymentStatus: "PAID",
                status: "CONFIRMED", // Or PROCESSING
                paymentMethod: "esewa",
                // Store transaction code if needed, maybe in a metadata field or creating a Payment record
                // For simplicity, just update status
            },
        });

        return NextResponse.redirect(new URL(`/checkout/success?orderId=${transaction_uuid}`, req.url));
    } catch (error) {
        console.error("Esewa Callback Error:", error);
        return NextResponse.redirect(new URL("/checkout/failed?reason=server_error", req.url));
    }
}
