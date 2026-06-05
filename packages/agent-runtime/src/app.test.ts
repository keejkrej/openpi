import { describe, expect, test } from "bun:test"
import { Schema } from "effect"

import { AlohaLoopConfig } from "./config.js"

describe("AlohaLoopConfig", () => {
  test("decodes defaults", () => {
    const config = Schema.decodeSync(AlohaLoopConfig)({ host: "localhost" })
    expect(config.port).toBe(8000)
    expect(config.actionHorizon).toBe(10)
    expect(config.useMockWorld).toBe(true)
  })
})
