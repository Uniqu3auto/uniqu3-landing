import type { Metadata } from "next";
import { BookPage } from "@/components/BookPage";

export const metadata: Metadata = { title: "Booking — UNIQU3" };

export default function Page() {
  return <BookPage role="customer" />;
}
