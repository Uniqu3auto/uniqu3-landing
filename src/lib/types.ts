export type Role = "customer" | "mechanic";

export type ZipStatus = "live" | "expanding" | "not_available";

export type Profile = {
  id: string;
  role: Role;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  street: string | null;
  apt: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  marketing_opt_in: boolean;
  years_experience: number | null;
  services: string[] | null;
  is_admin: boolean;
  created_at: string;
};

export function isRole(value: string): value is Role {
  return value === "customer" || value === "mechanic";
}

export function hasAddress(profile: Profile | null): boolean {
  return Boolean(profile?.zip && profile.street && profile.city && profile.state);
}

export function otherRole(role: Role): Role {
  return role === "customer" ? "mechanic" : "customer";
}
