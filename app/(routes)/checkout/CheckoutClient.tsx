"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CreditCard,
  MapPin,
  User,
  Loader2,
  ShoppingBag,
  Lock,
  Gift,
  Truck,
  Shield,
  Star,
} from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import AuthGuard from "@/components/AuthGuard";

interface CheckoutForm {
  // Shipping Information
  shippingName: string;
  shippingEmail: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingZip: string;

  // Billing Information
  billingName: string;
  billingAddress: string;
  billingCity: string;
  billingState: string;
  billingZip: string;
  sameAsShipping: boolean;

  // Payment - we'll handle this with state, but keeping it in form if needed or separate
  paymentMethod: "esewa" | "khalti" | "cod";
}

function CheckoutContent() {
  const { items, getTotalPrice, getTotalItems, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const router = useRouter();

  const [form, setForm] = useState<CheckoutForm>({
    shippingName: "",
    shippingEmail: user?.email || "",
    shippingPhone: "",
    shippingAddress: "",
    shippingCity: "",
    shippingState: "",
    shippingZip: "",
    billingName: "",
    billingAddress: "",
    billingCity: "",
    billingState: "",
    billingZip: "",
    sameAsShipping: true,
    paymentMethod: "esewa",
  });

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const subtotal = getTotalPrice();
  const baseShipping = subtotal > 100 ? 0 : 9.99; // Could adjust this rule later
  const shipping = baseShipping;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  useEffect(() => {
    if (items.length === 0) {
      router.push("/");
    }
  }, [items.length, router]);

  const handleInputChange = (
    field: keyof CheckoutForm,
    value: string | boolean
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSameAsShippingChange = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      sameAsShipping: checked,
      ...(checked && {
        billingName: prev.shippingName,
        billingAddress: prev.shippingAddress,
        billingCity: prev.shippingCity,
        billingState: prev.shippingState,
        billingZip: prev.shippingZip,
      }),
    }));
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          const address = data.address;

          setForm((prev) => ({
            ...prev,
            shippingCity: address.city || address.town || address.village || "",
            shippingState: address.state || "",
            shippingZip: address.postcode || "",
            // Ideally we'd map street too but it varies
            shippingAddress: address.road ? `${address.road}` : prev.shippingAddress,
          }));
        } catch (error) {
          console.error("Error fetching location:", error);
          alert("Failed to fetch address details");
        }
      },
      () => {
        alert("Unable to retrieve your location");
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Create request payload
      // If doing Payment Integration, we might not create order immediately 
      // OR we create order then initiate payment.
      // For now, let's create order as PENDING then redirect to payment.

      const orderData = {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.product.price,
        })),
        total,
        shippingAddress: {
          name: form.shippingName,
          email: form.shippingEmail,
          phone: form.shippingPhone,
          address: form.shippingAddress,
          city: form.shippingCity,
          state: form.shippingState,
          zip: form.shippingZip,
          country: "Nepal", // Enforced
        },
        billingAddress: form.sameAsShipping ? {
          name: form.shippingName,
          address: form.shippingAddress,
          city: form.shippingCity,
          state: form.shippingState,
          zip: form.shippingZip,
          country: "Nepal",
        } : {
          name: form.billingName,
          address: form.billingAddress,
          city: form.billingCity,
          state: form.billingState,
          zip: form.billingZip,
          country: "Nepal",
        },
        paymentMethod: form.paymentMethod,
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Order creation failed");
      }

      // If payment method is eSewa, initiate payment
      if (form.paymentMethod === "esewa") {
        try {
          const paymentResponse = await fetch("/api/payment/esewa", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: data.orderId }),
          });

          const paymentData = await paymentResponse.json();

          if (!paymentResponse.ok) {
            throw new Error(paymentData.error || "Failed to initiate eSewa payment");
          }

          // Create and submit hidden form
          const formElem = document.createElement("form");
          formElem.action = paymentData.url;
          formElem.method = "POST";
          formElem.style.display = "none";

          Object.entries(paymentData.paymentData).forEach(([key, value]) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = key;
            input.value = value as string;
            formElem.appendChild(input);
          });

          document.body.appendChild(formElem);
          formElem.submit();
          return; // Stop execution to allow redirect
        } catch (paymentError: any) {
          console.error("Payment initiation error:", paymentError);
          throw new Error("Order created but payment initiation failed. Please check your orders.");
        }
      }

      // If payment method is Khalti, initiate payment
      if (form.paymentMethod === "khalti") {
        try {
          const paymentResponse = await fetch("/api/payment/khalti", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: data.orderId }),
          });

          const paymentData = await paymentResponse.json();

          if (!paymentResponse.ok) {
            throw new Error(paymentData.error || "Failed to initiate Khalti payment");
          }

          if (paymentData.url) {
            window.location.href = paymentData.url;
            return;
          } else {
            throw new Error("Invalid response from payment gateway");
          }

        } catch (paymentError: any) {
          console.error("Khalti Initiation Error:", paymentError);
          throw new Error("Order created but payment initiation failed. Please check your orders.");
        }
      }

      // For COD or other methods, clear cart and redirect to success page
      clearCart();
      router.push(`/checkout/success?orderId=${data.orderId}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto p-6 text-center">
        <ShoppingBag className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Your cart is empty
        </h2>
        <p className="text-gray-600 mb-4">
          Add some items to your cart before checking out
        </p>
        <Button onClick={() => router.push("/")}>Continue Shopping</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Secure Checkout
          </h1>
          <p className="text-gray-600 text-lg">
            Complete your order safely and securely
          </p>
          <div className="flex items-center justify-center gap-6 mt-4 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span>SSL Encrypted</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-green-600" />
              <span>Secure Payment</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-green-600" />
              <span>Trusted by 50k+ customers</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Shipping Information */}
              <Card className="shadow-lg border-0">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <MapPin className="h-6 w-6 text-blue-600" />
                    Shipping Information
                  </CardTitle>
                  <CardDescription className="text-base">
                    Where should we deliver your order?
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Full Name *
                      </label>
                      <Input
                        value={form.shippingName}
                        onChange={(e) =>
                          handleInputChange("shippingName", e.target.value)
                        }
                        placeholder="John Doe"
                        className="h-12"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Email Address *
                      </label>
                      <Input
                        type="email"
                        value={form.shippingEmail}
                        onChange={(e) =>
                          handleInputChange("shippingEmail", e.target.value)
                        }
                        placeholder="john@example.com"
                        className="h-12"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Primary Phone *
                    </label>
                    <Input
                      type="tel"
                      value={form.shippingPhone}
                      onChange={(e) =>
                        handleInputChange("shippingPhone", e.target.value)
                      }
                      placeholder="+1 (555) 123-4567"
                      className="h-12"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        Street Address *
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={detectLocation}
                        className="flex items-center gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                      >
                        <MapPin className="h-4 w-4" />
                        Detect Location
                      </Button>
                    </div>
                    <Input
                      value={form.shippingAddress}
                      onChange={(e) =>
                        handleInputChange("shippingAddress", e.target.value)
                      }
                      placeholder="123 Main Street"
                      className="h-12"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        City *
                      </label>
                      <Input
                        value={form.shippingCity}
                        onChange={(e) =>
                          handleInputChange("shippingCity", e.target.value)
                        }
                        placeholder="Kathmandu"
                        className="h-12"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        State *
                      </label>
                      <Input
                        value={form.shippingState}
                        onChange={(e) =>
                          handleInputChange("shippingState", e.target.value)
                        }
                        placeholder="Bagmati"
                        className="h-12"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        ZIP Code *
                      </label>
                      <Input
                        value={form.shippingZip}
                        onChange={(e) =>
                          handleInputChange("shippingZip", e.target.value)
                        }
                        placeholder="44600"
                        className="h-12"
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>



              {/* Billing Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Billing Information
                  </CardTitle>
                  <CardDescription>Payment and billing details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sameAsShipping"
                      checked={form.sameAsShipping}
                      onCheckedChange={handleSameAsShippingChange}
                    />
                    <label
                      htmlFor="sameAsShipping"
                      className="text-sm text-gray-700"
                    >
                      Same as shipping address
                    </label>
                  </div>

                  {!form.sameAsShipping && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Full Name
                        </label>
                        <Input
                          value={form.billingName}
                          onChange={(e) =>
                            handleInputChange("billingName", e.target.value)
                          }
                          placeholder="John Doe"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Address
                        </label>
                        <Input
                          value={form.billingAddress}
                          onChange={(e) =>
                            handleInputChange("billingAddress", e.target.value)
                          }
                          placeholder="123 Main Street"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            City
                          </label>
                          <Input
                            value={form.billingCity}
                            onChange={(e) =>
                              handleInputChange("billingCity", e.target.value)
                            }
                            placeholder="New York"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            State
                          </label>
                          <Input
                            value={form.billingState}
                            onChange={(e) =>
                              handleInputChange("billingState", e.target.value)
                            }
                            placeholder="NY"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            ZIP Code
                          </label>
                          <Input
                            value={form.billingZip}
                            onChange={(e) =>
                              handleInputChange("billingZip", e.target.value)
                            }
                            placeholder="10001"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment Information */}
              {/* Payment Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Payment Method
                  </CardTitle>
                  <CardDescription>
                    Select your preferred payment method
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup
                    value={form.paymentMethod}
                    onValueChange={(value) =>
                      handleInputChange("paymentMethod", value)
                    }
                    className="grid grid-cols-1 gap-4"
                  >
                    <div>
                      <RadioGroupItem
                        value="esewa"
                        id="esewa"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="esewa"
                        className="flex items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-green-500 peer-data-[state=checked]:bg-green-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded bg-green-500 flex items-center justify-center text-white font-bold text-xs">
                            eSewa
                          </div>
                          <div className="space-y-1">
                            <div className="font-semibold">eSewa Mobile Wallet</div>
                            <div className="text-xs text-gray-500">Pay with eSewa</div>
                          </div>
                        </div>
                      </Label>
                    </div>

                    <div>
                      <RadioGroupItem
                        value="khalti"
                        id="khalti"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="khalti"
                        className="flex items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-purple-500 peer-data-[state=checked]:bg-purple-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded bg-purple-700 flex items-center justify-center text-white font-bold text-xs">
                            Khalti
                          </div>
                          <div className="space-y-1">
                            <div className="font-semibold">Khalti Digital Wallet</div>
                            <div className="text-xs text-gray-500">Pay with Khalti</div>
                          </div>
                        </div>
                      </Label>
                    </div>

                    <div>
                      <RadioGroupItem
                        value="cod"
                        id="cod"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="cod"
                        className="flex items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-blue-500 peer-data-[state=checked]:bg-blue-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded bg-gray-500 flex items-center justify-center text-white font-bold text-xs">
                            COD
                          </div>
                          <div className="space-y-1">
                            <div className="font-semibold">Cash on Delivery</div>
                            <div className="text-xs text-gray-500">Pay when you receive</div>
                          </div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>



              <Button
                type="submit"
                size="lg"
                disabled={isLoading}
                className="
                  w-full h-14 text-lg font-semibold
                  bg-green-600 text-white
                  hover:bg-green-700
                  disabled:bg-green-400 disabled:text-white
                  flex items-center justify-center
                "
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin text-white" />
                    Processing Your Order...
                  </>
                ) : (
                  `Pay NRS ${total.toFixed(2)}`
                )}
              </Button>

            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-6 shadow-xl border-0">
              <CardHeader className="bg-gradient-to-r from-gray-50 to-slate-50">
                <CardTitle className="text-xl">Order Summary</CardTitle>
                <CardDescription className="text-base">
                  {getTotalItems()} items in your cart
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                {/* Cart Items */}
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg"
                    >
                      <img
                        src={item.product.image || "/placeholder.svg"}
                        alt={item.product.name}
                        className="h-16 w-16 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-sm">
                          {item.product.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          Quantity: {item.quantity}
                        </p>
                      </div>
                      <p className="font-bold text-lg">
                        NRS{" "}
                        {(
                          Number.parseFloat(item.product.price.toString()) *
                          item.quantity
                        ).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Order Totals */}
                <div className="space-y-3">
                  <div className="flex justify-between text-base">
                    <span>Subtotal</span>
                    <span className="font-semibold">
                      NRS {subtotal.toFixed(2)}
                    </span>
                  </div>

                  {baseShipping > 0 && (
                    <div className="flex justify-between text-base">
                      <span>Standard Shipping</span>
                      <span className="font-semibold">
                        NRS {baseShipping.toFixed(2)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-base">
                    <span>Tax</span>
                    <span className="font-semibold">NRS {tax.toFixed(2)}</span>
                  </div>

                  <Separator />

                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span>NRS {total.toFixed(2)}</span>
                  </div>
                </div>

                {subtotal > 100 && (
                  <div className="bg-green-50 text-green-800 p-4 rounded-lg text-sm border border-green-200">
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4" />
                      <span className="font-semibold">
                        Free Standard Shipping!
                      </span>
                    </div>
                    <p className="mt-1">You saved NRS 9.99 on shipping</p>
                  </div>
                )}

                <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-4 w-4" />
                    <span className="font-semibold">Secure Checkout</span>
                  </div>
                  <p>Your payment information is encrypted and protected</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutClient() {
  return (
    <AuthGuard requireAuth>
      <CheckoutContent />
    </AuthGuard>
  );
}
