import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";

export default async function AdminDashboard() {
    const cookieStore = cookies();
    const adminToken = (await cookieStore).get("admin_token");

    if (!adminToken || adminToken.value !== "authenticated") {
        redirect("/admin/login");
    }

    const orders = await prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            user: true, // If we want user details
        }
    });

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        Total Orders: {orders.length}
                    </div>
                </div>

                <Card className="dark:bg-gray-900 dark:border-gray-800">
                    <CardHeader>
                        <CardTitle className="dark:text-white">Recent Orders</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order ID</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Payment</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {orders.map((order) => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium text-xs font-mono text-gray-500">
                                            {order.id.slice(-8)}
                                        </TableCell>
                                        <TableCell>
                                            {/* Using shipping name or user email */}
                                            {(order.shippingAddress as any)?.name || order.user?.email || "Guest"}
                                        </TableCell>
                                        <TableCell>{format(new Date(order.createdAt), "PPp")}</TableCell>
                                        <TableCell>
                                            <Badge variant={order.status === "DELIVERED" ? "default" : "secondary"}>
                                                {order.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1">
                                                <Badge variant="outline" className="w-fit">
                                                    {order.paymentMethod.toUpperCase()}
                                                </Badge>
                                                <span className={`text-xs font-semibold ${order.paymentStatus === 'PAID' ? 'text-green-600' : 'text-yellow-600'}`}>
                                                    {order.paymentStatus}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-bold">
                                            NPR {Number(order.total).toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
