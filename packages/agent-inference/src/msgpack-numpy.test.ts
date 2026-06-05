import { describe, expect, test } from "bun:test"

import { decodeMsgpack, encodeMsgpack } from "./msgpack-numpy.js"

describe("msgpack-numpy", () => {
  test("round-trips nested dict with ndarray leaves", () => {
    const original = {
      state: new Float32Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
      images: {
        cam_high: new Uint8Array(3 * 224 * 224),
      },
      prompt: "pick up the cube",
    }

    const bytes = encodeMsgpack(original)
    const decoded = decodeMsgpack(bytes) as typeof original

    expect(decoded.prompt).toBe("pick up the cube")
    expect(decoded.state).toBeInstanceOf(Float32Array)
    expect((decoded.state as Float32Array).length).toBe(14)
    expect(decoded.images.cam_high).toBeInstanceOf(Uint8Array)
    expect((decoded.images.cam_high as Uint8Array).length).toBe(3 * 224 * 224)
  })

  test("preserves 2D action chunk ndarray", () => {
    const actions = new Float32Array(10 * 14)
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 14; j++) {
        actions[i * 14 + j] = i
      }
    }

    const chunk = { actions }
    const decoded = decodeMsgpack(encodeMsgpack(chunk)) as { actions: Float32Array }

    expect(decoded.actions).toBeInstanceOf(Float32Array)
    expect(decoded.actions.length).toBe(140)
    expect(decoded.actions[14]).toBe(1)
  })
})
