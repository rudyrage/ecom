import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const pidx = searchParams.get("pidx");
        const transactionId = searchParams.get("transaction_id");
        const amount = searchParams.get("amount");
        const status = searchParams.get("status");
        const purchaseOrderId = searchParams.get("purchase_order_id");

        if (!pidx) {
            return NextResponse.redirect(new URL("/checkout/failed?reason=no_pidx", req.url));
        }

        if (status !== "Completed") {
            return NextResponse.redirect(new URL(`/checkout/failed?reason=${status}`, req.url));
        }

        // Verify Payment
        const khaltiSecretKey = process.env.KHALTI_LIVE_SECRET_KEY;
        if (!khaltiSecretKey) {
            console.error("KHALTI_LIVE_SECRET_KEY missing");
            return NextResponse.redirect(new URL("/checkout/failed?reason=server_config", req.url));
        }

        const verifyResponse = await fetch("https://a.khalti.com/api/v2/epayment/lookup/", {
            method: "POST",
            headers: {
                "Authorization": `Key ${khaltiSecretKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ pidx }),
        });

        const verifyData = await verifyResponse.json();

        if (verifyData.status !== "Completed") {
            return NextResponse.redirect(new URL("/checkout/failed?reason=verification_failed", req.url));
        }

        // verifyData.purchase_order_id should match the order ID we verify against if needed
        const orderId = verifyData.purchase_order_id;

        if (!orderId) {
            return NextResponse.redirect(new URL("/checkout/failed?reason=invalid_order_id", req.url));
        }

        // Update order
        await prisma.order.update({
            where: { id: orderId },
            data: {
                paymentStatus: "PAID",
                status: "CONFIRMED", // Or PROCESSING
                paymentMethod: "khalti",
                // We can store pidx or transactionId if we had columns for it
            }
        });

        return NextResponse.redirect(new URL(`/checkout/success?orderId=${orderId}`, req.url));

    } catch (error) {
        console.error("Khalti Callback Error:", error);
        return NextResponse.redirect(new URL("/checkout/failed?reason=server_error", req.url));
    }
}
