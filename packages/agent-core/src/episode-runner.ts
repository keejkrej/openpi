import type { AlohaSimObservation } from "@openpi/agent-domain"
import { Effect } from "effect"

import { Subscriber } from "./subscriber.js"
import { World } from "./world.js"

export interface EpisodeRunnerConfig {
  readonly maxHz: number
  readonly numEpisodes: number
  readonly maxEpisodeSteps: number
}

export const runEpisodes = <E, R>(
  config: EpisodeRunnerConfig,
  step: (observation: AlohaSimObservation) => Effect.Effect<void, E, R>,
): Effect.Effect<void, E, World | Subscriber | R> =>
  Effect.gen(function* () {
    const world = yield* World
    const subscriber = yield* Subscriber

    for (let episode = 0; episode < config.numEpisodes; episode++) {
      yield* world.reset()
      yield* subscriber.onEpisodeStart()

      let steps = 0
      while (true) {
        const done = yield* world.isDone()
        if (done) break
        if (config.maxEpisodeSteps > 0 && steps >= config.maxEpisodeSteps) break

        const observation = yield* world.getObservation()
        yield* step(observation)
        steps++

        if (config.maxHz > 0) {
          yield* Effect.sleep(`${1 / config.maxHz} seconds`)
        }
      }

      yield* subscriber.onEpisodeEnd()
    }

    yield* world.reset()
  })
