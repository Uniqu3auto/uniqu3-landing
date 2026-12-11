const TRANSLITERATION: Record<string, number> = {
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  E: 5,
  F: 6,
  G: 7,
  H: 8,
  J: 1,
  K: 2,
  L: 3,
  M: 4,
  N: 5,
  P: 7,
  R: 9,
  S: 2,
  T: 3,
  U: 4,
  V: 5,
  W: 6,
  X: 7,
  Y: 8,
  Z: 9,
};

const WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export function normalizeVin(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** 17 characters, no I/O/Q, and a correct check digit. */
export function isValidVin(input: string): boolean {
  const vin = normalizeVin(input);
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return false;
  let sum = 0;
  for (let index = 0; index < 17; index += 1) {
    const character = vin[index];
    const value = /[0-9]/.test(character) ? Number(character) : TRANSLITERATION[character];
    if (value === undefined) return false;
    sum += value * WEIGHTS[index];
  }
  const remainder = sum % 11;
  const expected = remainder === 10 ? "X" : String(remainder);
  return vin[8] === expected;
}
