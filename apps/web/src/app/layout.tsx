import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_PRODUCT_NAME || "HotelFlow — Multi-Tenant Hotel Booking Engine",
  description: "Commercial multi-tenant hotel booking engine, inventory, and payment SaaS.",
  icons: {
    icon: "/hotelflow-icon.svg?v=1",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
