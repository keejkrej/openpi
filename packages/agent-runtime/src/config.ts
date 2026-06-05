import { Schema } from "effect"

export const AlohaLoopConfig = Schema.Struct({
  host: Schema.String,
  port: Schema.optionalWith(Schema.Number, { default: () => 8000 }),
  apiKey: Schema.optional(Schema.String),
  actionHorizon: Schema.optionalWith(Schema.Number, { default: () => 10 }),
  actionDim: Schema.optionalWith(Schema.Number, { default: () => 14 }),
  maxHz: Schema.optionalWith(Schema.Number, { default: () => 50 }),
  numEpisodes: Schema.optionalWith(Schema.Number, { default: () => 1 }),
  maxEpisodeSteps: Schema.optionalWith(Schema.Number, { default: () => 100 }),
  maxGraphSteps: Schema.optionalWith(Schema.Number, { default: () => 10_000 }),
  mockMaxSteps: Schema.optionalWith(Schema.Number, { default: () => 5 }),
  useMockWorld: Schema.optionalWith(Schema.Boolean, { default: () => true }),
})

export type AlohaLoopConfig = typeof AlohaLoopConfig.Type
