import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    return NextResponse.redirect(new URL("/checkout/failed?reason=esewa_failed_legacy", req.url));
}
