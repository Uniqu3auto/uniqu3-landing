import { wrongRoleMessage } from "./account-role";

export const BOOK_ACCOUNT_NOTE = "Create a free account to book a service.";

export function customerBookHref(nextPath: string): string {
  const params = new URLSearchParams({ mode: "signup", next: nextPath, book: "1" });
  return `/login/customer?${params.toString()}`;
}

export function bookingDenied(role: string | null): { status: number; error: string } | null {
  if (!role) return { status: 401, error: BOOK_ACCOUNT_NOTE };
  if (role === "customer") return null;
  if (role === "mechanic") return { status: 403, error: wrongRoleMessage("mechanic") };
  return { status: 403, error: "This account can't book a service." };
}
