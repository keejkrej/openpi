import { Schema } from "effect"

/** CHW uint8 image tensor: shape [3, H, W]. */
export const ChwUint8Image = Schema.declare(
  (input: unknown): input is Uint8Array => input instanceof Uint8Array && input.length === 3 * 224 * 224,
)

export const AlohaSimObservation = Schema.Struct({
  state: Schema.Array(Schema.Number),
  images: Schema.Struct({
    cam_high: ChwUint8Image,
  }),
  prompt: Schema.optional(Schema.String),
})

export type AlohaSimObservation = typeof AlohaSimObservation.Type

export const AlohaSimAction = Schema.Struct({
  actions: Schema.Array(Schema.Number),
})

export type AlohaSimAction = typeof AlohaSimAction.Type

/** Policy server response after AlohaOutputs transform. */
export const PolicyActionResponse = Schema.Struct({
  actions: Schema.Array(Schema.Array(Schema.Number)),
  state: Schema.optional(Schema.Array(Schema.Number)),
  policy_timing: Schema.optional(
    Schema.Struct({
      infer_ms: Schema.Number,
    }),
  ),
  server_timing: Schema.optional(
    Schema.Struct({
      infer_ms: Schema.Number,
      prev_total_ms: Schema.optional(Schema.Number),
    }),
  ),
})

export type PolicyActionResponse = typeof PolicyActionResponse.Type
