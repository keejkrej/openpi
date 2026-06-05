import { describe, expect, test } from "bun:test"
import { Effect, Layer } from "effect"

import { PolicyClient } from "@openpi/agent-inference"

import { makeActionChunkBrokerLayer, PolicyBroker } from "./action-chunk-broker.js"

describe("ActionChunkBroker", () => {
  test("reuses cached chunk for horizon steps", async () => {
    let inferCalls = 0
    const actions = new Float32Array(42)
    for (let i = 0; i < 42; i++) actions[i] = i

    const clientLayer = Layer.succeed(
      PolicyClient,
      PolicyClient.of({
        metadata: {},
        infer: () =>
          Effect.sync(() => {
            inferCalls++
            return { actions }
          }),
        reset: () => Effect.void,
      }),
    )

    const program = Effect.gen(function* () {
      const broker = yield* PolicyBroker
      const obs = { state: new Float32Array(14) }
      const a0 = yield* broker.infer(obs)
      const a1 = yield* broker.infer(obs)
      const a2 = yield* broker.infer(obs)
      const a3 = yield* broker.infer(obs)
      return { a0, a1, a2, a3, inferCalls }
    })

    const result = await Effect.runPromise(
      program.pipe(
        Effect.provide(makeActionChunkBrokerLayer({ actionHorizon: 3, actionDim: 14 })),
        Effect.provide(clientLayer),
      ),
    )

    expect(result.inferCalls).toBe(2)
    expect(result.a0["actions"]).toBeInstanceOf(Float32Array)
    expect((result.a0["actions"] as Float32Array)[0]).toBe(0)
    expect((result.a1["actions"] as Float32Array)[0]).toBe(14)
    expect((result.a2["actions"] as Float32Array)[0]).toBe(28)
    expect((result.a3["actions"] as Float32Array)[0]).toBe(0)
  })
})
