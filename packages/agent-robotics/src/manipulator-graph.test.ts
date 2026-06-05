import { describe, expect, test } from "bun:test"
import { Effect, Layer } from "effect"

import { makeActionChunkBrokerLayer } from "./action-chunk-broker.js"
import { makeManipulatorGraph } from "./manipulator-graph.js"
import { makeMockWorldLayer } from "./mock-world.js"
import { PolicyClient } from "@openpi/agent-inference"

describe("ManipulatorGraph", () => {
  test("runs perceive-plan-act against mock world", async () => {
    const actions = new Float32Array(10 * 14)
    for (let i = 0; i < actions.length; i++) actions[i] = 0.1

    const clientLayer = Layer.succeed(
      PolicyClient,
      PolicyClient.of({
        metadata: { model: "mock" },
        infer: () => Effect.succeed({ actions }),
        reset: () => Effect.void,
      }),
    )

    const program = Effect.gen(function* () {
      const { graph } = makeManipulatorGraph({ maxGraphSteps: 100 })
      return yield* graph.run(
        { phase: "perceive", tick: 0, chunkIndex: 0 },
        15,
      )
    })

    const final = await Effect.runPromise(
      program.pipe(
        Effect.provide(makeMockWorldLayer({ maxSteps: 3 })),
        Effect.provide(makeActionChunkBrokerLayer({ actionHorizon: 10, actionDim: 14 })),
        Effect.provide(clientLayer),
      ),
    )

    expect(final.tick).toBeGreaterThan(0)
    expect(final.phase === "done" || final.phase === "perceive").toBe(true)
  })
})
