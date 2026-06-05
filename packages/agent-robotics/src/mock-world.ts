import type { AlohaSimAction, AlohaSimObservation } from "@openpi/agent-domain"
import { World } from "@openpi/agent-core"
import { Effect, Layer, Ref } from "effect"

export interface MockWorldConfig {
  readonly maxSteps: number
  readonly stateDim?: number | undefined
}

export const makeMockWorldLayer = (config: MockWorldConfig): Layer.Layer<World> =>
  Layer.effect(
    World,
    Effect.gen(function* () {
      const stepRef = yield* Ref.make(0)
      const doneRef = yield* Ref.make(false)
      const actionsRef = yield* Ref.make<Array<AlohaSimAction>>([])
      const stateDim = config.stateDim ?? 14

      return World.of({
        reset: () =>
          Effect.gen(function* () {
            yield* Ref.set(stepRef, 0)
            yield* Ref.set(doneRef, false)
            yield* Ref.set(actionsRef, [])
          }),
        getObservation: () =>
          Effect.gen(function* () {
            const step = yield* Ref.get(stepRef)
            return {
              state: Array.from({ length: stateDim }, (_, i) => Math.sin(i + step)),
              images: {
                cam_high: new Uint8Array(3 * 224 * 224),
              },
            }
          }),
        applyAction: (action) =>
          Effect.gen(function* () {
            const actions = yield* Ref.get(actionsRef)
            yield* Ref.set(actionsRef, [...actions, action])
            const step = yield* Ref.get(stepRef)
            const next = step + 1
            yield* Ref.set(stepRef, next)
            if (next >= config.maxSteps) {
              yield* Ref.set(doneRef, true)
            }
          }),
        isDone: () => Ref.get(doneRef),
      })
    }),
  )
