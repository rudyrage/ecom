import type React from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import CategoryNav from "@/components/CategoryNav";
import Breadcrumb from "@/components/Breadcrumb";
import Footer from "@/components/Footer";

import CartProvider from "@/components/CartProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MyShop - Your Online Shopping Destination",
  description:
    "Discover quality products at great prices with fast delivery and exceptional customer service.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <CartProvider />
        <Header />
        <CategoryNav />
        <Breadcrumb />
        <main className="min-h-screen">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
