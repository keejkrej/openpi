import { describe, expect, test } from "bun:test"

import { decodeNdArray, encodeNdArray } from "./ndarray.js"

describe("ndarray codec", () => {
  test("round-trips float32 vector", () => {
    const original = new Float32Array([1, 2, 3, 4])
    const wire = encodeNdArray(original)
    const decoded = decodeNdArray(wire)
    expect(decoded).toBeInstanceOf(Float32Array)
    expect(Array.from(decoded as Float32Array)).toEqual([1, 2, 3, 4])
  })

  test("round-trips uint8 array", () => {
    const original = new Uint8Array([10, 20, 30])
    const wire = encodeNdArray(original)
    const decoded = decodeNdArray(wire)
    expect(decoded).toBeInstanceOf(Uint8Array)
    expect(Array.from(decoded as Uint8Array)).toEqual([10, 20, 30])
  })
})
