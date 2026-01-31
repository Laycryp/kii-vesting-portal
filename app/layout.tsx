import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import '@rainbow-me/rainbowkit/styles.css';
import { Providers } from "./providers"; // استيراد من نفس المجلد

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Kii Vesting Portal",
  description: "Create token vesting schedules on KiiChain",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
