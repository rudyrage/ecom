"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/cart.store";

export default function CartProvider() {
    const fetchCart = useCartStore((state) => state.fetchCart);

    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    return null;
}
