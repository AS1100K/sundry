// Fixed-point arithmetic for numeric(20, 8) columns. Postgres numeric
// values round-trip as strings through drizzle — parsing them as JS
// numbers would risk float precision loss, so amounts are scaled to
// bigint (x 10^8) for exact add/subtract/compare.

const SCALE = 8
const SCALE_FACTOR = 10n ** BigInt(SCALE)

export const toScaled = (value: string): bigint => {
  const negative = value.startsWith("-")
  const unsigned = negative ? value.slice(1) : value
  const [whole, fraction = ""] = unsigned.split(".")
  const paddedFraction = (fraction + "0".repeat(SCALE)).slice(0, SCALE)
  const scaled = BigInt(whole || "0") * SCALE_FACTOR + BigInt(paddedFraction)
  return negative ? -scaled : scaled
}

// Multiplies two already-scaled bigints (each representing value * 10^8),
// rescaling the 10^16 product back down to 10^8. Truncates any remainder
// past the 8th decimal place, matching toScaled's truncation behavior.
export const multiplyScaled = (a: bigint, b: bigint): bigint =>
  (a * b) / SCALE_FACTOR

export const fromScaled = (value: bigint): string => {
  const negative = value < 0n
  const abs = negative ? -value : value
  const whole = abs / SCALE_FACTOR
  const fraction = (abs % SCALE_FACTOR).toString().padStart(SCALE, "0")
  return `${negative ? "-" : ""}${whole}.${fraction}`
}
