import { Schema } from "effect"

import { AlohaSimAction, AlohaSimObservation } from "./aloha.js"

export const ManipulatorPhase = Schema.Literal("perceive", "plan", "act", "done")

export type ManipulatorPhase = typeof ManipulatorPhase.Type

export const ActionChunk = Schema.Struct({
  actions: Schema.Array(Schema.Array(Schema.Number)),
})

export type ActionChunk = typeof ActionChunk.Type

export const ManipulatorState = Schema.Struct({
  phase: ManipulatorPhase,
  tick: Schema.Number,
  observation: Schema.optional(AlohaSimObservation),
  action: Schema.optional(AlohaSimAction),
  chunk: Schema.optional(ActionChunk),
  chunkIndex: Schema.Number,
})

export type ManipulatorState = typeof ManipulatorState.Type

export const initialManipulatorState = (): ManipulatorState => ({
  phase: "perceive",
  tick: 0,
  chunkIndex: 0,
})
