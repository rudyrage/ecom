import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle, ShoppingBag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CheckoutSuccessPage({
    searchParams,
}: {
    searchParams: { orderId: string };
}) {
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
            <Card className="max-w-md w-full text-center shadow-xl dark:bg-gray-900 dark:border-gray-800">
                <CardHeader>
                    <div className="mx-auto h-20 w-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
                        <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                        Order Confirmed!
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <p className="text-gray-600 dark:text-gray-400">
                        Thank you for your purchase. Your order has been successfully placed.
                    </p>

                    <div className="bg-gray-100 p-4 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">Order ID</p>
                        <p className="font-mono font-semibold text-gray-900">
                            {searchParams.orderId || "N/A"}
                        </p>
                    </div>

                    <div className="flex flex-col gap-3">
                        <Link href="/">
                            <Button className="w-full" size="lg">
                                <ShoppingBag className="mr-2 h-5 w-5" />
                                Continue Shopping
                            </Button>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
