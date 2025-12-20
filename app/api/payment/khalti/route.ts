import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
    try {
        const { orderId } = await req.json();

        if (!orderId) {
            return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                user: true
            }
        });

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 });
        }

        const khaltiPublicKey = process.env.KHALTI_LIVE_PUBLIC_KEY;
        const khaltiSecretKey = process.env.KHALTI_LIVE_SECRET_KEY; // Verify checks usually need Secret Key

        // For initiation, Khalti V2 ePayment API uses Authorization: Key <secret_key>
        // https://docs.khalti.com/khalti-epayment/

        if (!khaltiSecretKey) {
            console.error("KHALTI_LIVE_SECRET_KEY is missing");
            return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
        }

        const returnUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/payment/callback/khalti`;
        const websiteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        // Amount in Paisa (Rupees * 100)
        const amountInPaisa = Math.round(Number(order.total) * 100);

        const payload = {
            return_url: returnUrl,
            website_url: websiteUrl,
            amount: amountInPaisa,
            purchase_order_id: order.id,
            purchase_order_name: `Order #${order.id}`,
            customer_info: {
                name: (order.shippingAddress as any)?.name || "Customer",
                email: (order.shippingAddress as any)?.email || "customer@example.com",
                phone: (order.shippingAddress as any)?.phone || "9800000000",
            },
        };

        const response = await fetch("https://a.khalti.com/api/v2/epayment/initiate/", {
            method: "POST",
            headers: {
                Authorization: `Key ${khaltiSecretKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("Khalti Initiation Error:", data);
            return NextResponse.json({ error: data.detail || "Khalti payment initiation failed" }, { status: 400 });
        }

        // data.payment_url is where we redirect the user
        // data.pidx is the payment index we should store if we want (optional, but good for verification)

        return NextResponse.json({
            url: data.payment_url,
            pidx: data.pidx,
        });
    } catch (error) {
        console.error("Khalti route error:", error);
        return NextResponse.json(
            { error: "Failed to initiate payment" },
            { status: 500 }
        );
    }
}
