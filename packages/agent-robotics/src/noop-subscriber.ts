import { Subscriber } from "@openpi/agent-core"
import { Effect, Layer } from "effect"

export const NoopSubscriberLive = Layer.succeed(
  Subscriber,
  Subscriber.of({
    onEpisodeStart: () => Effect.void,
    onStep: () => Effect.void,
    onEpisodeEnd: () => Effect.void,
  }),
)
