import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Task-Management-App",
  description: "Manage tasks and projects efficiently", 
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-white text-gray-900">
        <main className="min-h-screen p-4">{children}</main>
      </body>
    </html>
  );
}
