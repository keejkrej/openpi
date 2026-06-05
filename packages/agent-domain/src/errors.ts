import { Schema } from "effect"

export class PolicyInferenceError extends Schema.TaggedError<PolicyInferenceError>()(
  "PolicyInferenceError",
  {
    reason: Schema.String,
  },
) {}

export class ParseError extends Schema.TaggedError<ParseError>()("ParseError", {
  reason: Schema.String,
  path: Schema.optional(Schema.String),
}) {}
