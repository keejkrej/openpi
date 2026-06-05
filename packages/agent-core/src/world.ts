import type { AlohaSimAction, AlohaSimObservation } from "@openpi/agent-domain"
import { Context, Effect } from "effect"

export class World extends Context.Tag("@openpi/World")<
  World,
  {
    readonly reset: () => Effect.Effect<void>
    readonly getObservation: () => Effect.Effect<AlohaSimObservation>
    readonly applyAction: (action: AlohaSimAction) => Effect.Effect<void>
    readonly isDone: () => Effect.Effect<boolean>
  }
>() {}
