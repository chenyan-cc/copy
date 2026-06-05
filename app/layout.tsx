import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "即梦AI - 一站式AI创作平台",
  description: "即梦AI创意工具平台 - Agent模式创作",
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
