import fc from "fast-check"
import { describe, expect, it } from "vitest"

import { fromScaled, multiplyScaled, toScaled } from "./decimal.js"

describe("toScaled", () => {
  it("scales a whole number", () => {
    expect(toScaled("50")).toBe(5_000_000_000n)
  })

  it("scales a decimal", () => {
    expect(toScaled("50.25")).toBe(5_025_000_000n)
  })

  it("scales a negative value", () => {
    expect(toScaled("-50.25")).toBe(-5_025_000_000n)
  })

  it("handles a missing whole part", () => {
    expect(toScaled(".5")).toBe(50_000_000n)
  })

  it("handles a missing fractional part", () => {
    expect(toScaled("5")).toBe(500_000_000n)
  })

  it("handles zero", () => {
    expect(toScaled("0")).toBe(0n)
  })

  it("collapses negative zero to zero", () => {
    expect(toScaled("-0")).toBe(0n)
    expect(toScaled("-0.00000000")).toBe(0n)
  })

  it("truncates (does not round) fractional digits beyond scale 8", () => {
    // The 9th decimal digit (9) is dropped entirely, not rounded up.
    expect(toScaled("1.123456789")).toBe(toScaled("1.12345678"))
    expect(toScaled("1.999999999")).toBe(toScaled("1.99999999"))
  })

  it("preserves exact precision beyond Number.MAX_SAFE_INTEGER", () => {
    const huge = "12345678901234567890.12345678"
    expect(toScaled(huge)).toBe(1234567890123456789012345678n)
  })

  it("silently ignores extra segments after a second '.' (documented current behavior)", () => {
    // Array destructuring `[whole, fraction = ""] = str.split(".")` only
    // reads the first two segments; a malformed multi-dot string does not
    // throw, it just drops everything after the second segment.
    expect(toScaled("1.2.3")).toBe(toScaled("1.2"))
  })

  it("throws on non-numeric input (documented current behavior)", () => {
    expect(() => toScaled("abc")).toThrow()
  })

  it("treats an empty string as zero (documented current behavior)", () => {
    // `"".split(".")` yields `[""]`, so `whole` is `""` and the `whole || "0"`
    // fallback kicks in — no error, silently resolves to 0n.
    expect(toScaled("")).toBe(0n)
  })
})

describe("fromScaled", () => {
  it("formats zero with 8 decimal places", () => {
    expect(fromScaled(0n)).toBe("0.00000000")
  })

  it("formats a positive whole number", () => {
    expect(fromScaled(5_000_000_000n)).toBe("50.00000000")
  })

  it("formats a negative value with a leading sign", () => {
    expect(fromScaled(-5_025_000_000n)).toBe("-50.25000000")
  })

  it("zero-pads short fractional parts", () => {
    expect(fromScaled(1_500_000n)).toBe("0.01500000")
  })

  it("never signs zero", () => {
    expect(fromScaled(-0n)).toBe("0.00000000")
  })
})

describe("multiplyScaled", () => {
  it("multiplies two scaled values", () => {
    expect(multiplyScaled(toScaled("2.5"), toScaled("4"))).toBe(toScaled("10"))
  })

  it("truncates any remainder past the 8th decimal place", () => {
    expect(multiplyScaled(toScaled("0.00000003"), toScaled("0.00000003"))).toBe(
      0n
    )
  })

  it("handles negative operands", () => {
    expect(multiplyScaled(toScaled("-2"), toScaled("3"))).toBe(toScaled("-6"))
  })
})

describe("toScaled / fromScaled round trip", () => {
  it("round-trips arbitrary scaled bigints through fromScaled -> toScaled", () => {
    fc.assert(
      fc.property(fc.bigInt(), (value) => {
        expect(toScaled(fromScaled(value))).toBe(value)
      })
    )
  })

  it("truncates any digits appended past the 8th decimal place", () => {
    fc.assert(
      fc.property(
        fc.bigInt(),
        fc.stringMatching(/^[0-9]{1,10}$/),
        (value, extraDigits) => {
          const canonical = fromScaled(value)
          expect(toScaled(canonical + extraDigits)).toBe(value)
        }
      )
    )
  })
})
