import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const data = searchParams.get("data");

    // Forward to real callback
    const targetUrl = new URL("/api/payment/callback/esewa", req.url);
    if (data) targetUrl.searchParams.set("data", data);

    return NextResponse.redirect(targetUrl);
}
