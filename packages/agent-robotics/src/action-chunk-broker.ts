import { PolicyInferenceError } from "@openpi/agent-domain"
import { Context, Effect, Layer } from "effect"

import { PolicyClient, type WireDict } from "@openpi/agent-inference"

export interface ActionChunkBrokerConfig {
  readonly actionHorizon: number
  readonly actionDim: number
}

export class PolicyBroker extends Context.Tag("@openpi/PolicyBroker")<
  PolicyBroker,
  {
    readonly infer: (observation: WireDict) => Effect.Effect<WireDict, PolicyInferenceError>
    readonly reset: () => Effect.Effect<void>
  }
>() {}

interface ChunkCache {
  result: WireDict | null
  curStep: number
}

const sliceWireDict = (data: WireDict, step: number, actionDim: number): WireDict => {
  const out: WireDict = {}
  for (const [key, value] of Object.entries(data)) {
    if (value instanceof Float32Array) {
      const flat = value
      const cols =
        flat.length > 0 && flat.length % actionDim === 0 ? actionDim : flat.length
      const row = new Float32Array(cols)
      const offset = step * cols
      for (let i = 0; i < cols && offset + i < flat.length; i++) {
        row[i] = flat[offset + i]!
      }
      out[key] = row
    } else if (value instanceof Uint8Array || value instanceof Int32Array) {
      const cols = value.length
      const row = value instanceof Uint8Array ? new Uint8Array(cols) : new Int32Array(cols)
      const offset = step * cols
      for (let i = 0; i < cols && offset + i < value.length; i++) {
        row[i] = value[offset + i]!
      }
      out[key] = row
    } else {
      out[key] = value
    }
  }
  return out
}

export const makeActionChunkBrokerLayer = (
  config: ActionChunkBrokerConfig,
): Layer.Layer<PolicyBroker, never, PolicyClient> =>
  Layer.effect(
    PolicyBroker,
    Effect.gen(function* () {
      const client = yield* PolicyClient
      const cache: ChunkCache = { result: null, curStep: 0 }

      const infer = (observation: WireDict): Effect.Effect<WireDict, PolicyInferenceError> =>
        Effect.gen(function* () {
          if (cache.result === null) {
            cache.result = yield* client.infer(observation)
            cache.curStep = 0
          }

          const sliced = sliceWireDict(cache.result, cache.curStep, config.actionDim)
          cache.curStep += 1

          if (cache.curStep >= config.actionHorizon) {
            cache.result = null
          }

          return sliced
        })

      const reset = () =>
        Effect.sync(() => {
          cache.result = null
          cache.curStep = 0
        })

      return PolicyBroker.of({ infer, reset })
    }),
  )
