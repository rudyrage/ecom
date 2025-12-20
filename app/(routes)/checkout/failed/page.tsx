import Link from "next/link";
import { Button } from "@/components/ui/button";
import { XCircle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CheckoutFailedPage({
    searchParams,
}: {
    searchParams: { reason: string };
}) {
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
            <Card className="max-w-md w-full text-center shadow-xl border-red-100 dark:bg-gray-900 dark:border-red-900/50">
                <CardHeader>
                    <div className="mx-auto h-20 w-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                        <XCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                        Payment Failed
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <p className="text-gray-600 dark:text-gray-400">
                        We couldn't process your payment. Please try again or use a different payment method.
                    </p>

                    {searchParams.reason && (
                        <div className="bg-red-50 p-3 rounded-lg border border-red-100">
                            <p className="text-sm text-red-600 font-medium">
                                Reason: {searchParams.reason}
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-3">
                        <Link href="/checkout">
                            <Button className="w-full" size="lg">
                                <RefreshCw className="mr-2 h-5 w-5" />
                                Try Again
                            </Button>
                        </Link>
                        <Link href="/">
                            <Button variant="outline" className="w-full">
                                Return to Home
                            </Button>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
