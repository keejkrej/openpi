import type { AlohaSimAction, AlohaSimObservation } from "@openpi/agent-domain"
import { Subscriber } from "@openpi/agent-core"
import { Effect, Layer } from "effect"

export const makeLoggingSubscriberLayer = (onLog: (message: string) => void) =>
  Layer.succeed(
    Subscriber,
    Subscriber.of({
      onEpisodeStart: () =>
        Effect.sync(() => {
          onLog("episode start")
        }),
      onStep: (observation: AlohaSimObservation, action: AlohaSimAction) =>
        Effect.sync(() => {
          onLog(
            `step state_dim=${observation.state.length} action_dim=${action.actions.length}`,
          )
        }),
      onEpisodeEnd: () =>
        Effect.sync(() => {
          onLog("episode end")
        }),
    }),
  )
