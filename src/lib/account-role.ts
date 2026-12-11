export type AccountRole = "customer" | "mechanic";

export function isAccountRole(value: unknown): value is AccountRole {
  return value === "customer" || value === "mechanic";
}

export function roleLabel(role: AccountRole): string {
  return role === "mechanic" ? "Mechanic" : "Customer";
}

export function wrongRoleMessage(actual: AccountRole): string {
  const label = roleLabel(actual);
  return `This account is a ${label.toLowerCase()} account. Go back and choose ${label} to sign in.`;
}

export function destinationFor(role: AccountRole, nextPath: string): string {
  return role === "mechanic" ? "/mechanic" : nextPath;
}
