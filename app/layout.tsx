import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "口袋画匠AI - 心中有想法，口袋有画匠",
  description: "口袋画匠AI - 心中有想法，口袋有画匠",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
