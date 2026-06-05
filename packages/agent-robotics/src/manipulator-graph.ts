import {
  type AlohaSimAction,
  initialManipulatorState,
  ManipulatorState,
} from "@openpi/agent-domain"
import type { ManipulatorState as ManipulatorStateType } from "@openpi/agent-domain"
import { compileGraph, END, type GraphEnd, World } from "@openpi/agent-core"
import { Effect, Schema } from "effect"

import { alohaSimToWire } from "./aloha-adapter.js"
import { PolicyBroker } from "./action-chunk-broker.js"

const toAlohaAction = (wire: Record<string, unknown>): AlohaSimAction => {
  const actions = wire["actions"]
  if (actions instanceof Float32Array) {
    return { actions: Array.from(actions) }
  }
  if (Array.isArray(actions)) {
    return { actions: actions as Array<number> }
  }
  throw new Error("Policy response missing actions field")
}

export interface ManipulatorGraphConfig {
  readonly maxGraphSteps: number
}

export const makeManipulatorGraph = (config: ManipulatorGraphConfig) => {
  const graph = compileGraph<ManipulatorStateType, Error, World | PolicyBroker>({
    name: "manipulator",
    entry: "perceive",
    nodes: {
      perceive: (state) =>
        Effect.gen(function* () {
          const world = yield* World
          const observation = yield* world.getObservation()
          return {
            ...state,
            observation,
            phase: "plan" as const,
          }
        }),
      plan: (state) =>
        Effect.gen(function* () {
          if (state.observation === undefined) {
            return yield* Effect.fail(new Error("Missing observation in plan phase"))
          }
          const broker = yield* PolicyBroker
          const wire = alohaSimToWire(state.observation)
          const response = yield* broker.infer(wire)
          const action = toAlohaAction(response)

          const actionsField = response["actions"]
          const chunk =
            actionsField instanceof Float32Array
              ? { actions: reshape2d(actionsField, 14) }
              : undefined

          return {
            ...state,
            action,
            chunk,
            chunkIndex: 0,
            phase: "act" as const,
          }
        }),
      act: (state) =>
        Effect.gen(function* () {
          if (state.action === undefined) {
            return yield* Effect.fail(new Error("Missing action in act phase"))
          }
          const world = yield* World
          yield* world.applyAction(state.action)
          const done = yield* world.isDone()
          return {
            ...state,
            phase: done ? ("done" as const) : ("perceive" as const),
            tick: state.tick + 1,
          }
        }),
    },
    route: (state, from): string | GraphEnd => {
      if (state.phase === "done") return END
      if (from === "perceive") return "plan"
      if (from === "plan") return "act"
      if (from === "act") return state.phase === "perceive" ? "perceive" : END
      return END
    },
  })

  const runEpisode = (initial = initialManipulatorState()) =>
    graph.run(initial, config.maxGraphSteps)

  const decodeState = Schema.decodeUnknown(ManipulatorState)

  return { graph, runEpisode, decodeState }
}

const reshape2d = (flat: Float32Array, cols: number): Array<Array<number>> => {
  const rows: Array<Array<number>> = []
  for (let i = 0; i < flat.length; i += cols) {
    rows.push(Array.from(flat.slice(i, i + cols)))
  }
  return rows
}
