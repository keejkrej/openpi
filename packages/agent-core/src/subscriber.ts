import type { AlohaSimAction, AlohaSimObservation } from "@openpi/agent-domain"
import { Context, Effect } from "effect"

export class Subscriber extends Context.Tag("@openpi/Subscriber")<
  Subscriber,
  {
    readonly onEpisodeStart: () => Effect.Effect<void>
    readonly onStep: (observation: AlohaSimObservation, action: AlohaSimAction) => Effect.Effect<void>
    readonly onEpisodeEnd: () => Effect.Effect<void>
  }
>() {}
