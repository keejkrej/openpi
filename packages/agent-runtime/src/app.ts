import { runEpisodes } from "@openpi/agent-core"
import { initialManipulatorState } from "@openpi/agent-domain"
import { makePolicyClientLayer } from "@openpi/agent-inference"
import {
  makeActionChunkBrokerLayer,
  makeLoggingSubscriberLayer,
  makeManipulatorGraph,
  makeMockWorldLayer,
} from "@openpi/agent-robotics"
import { Effect, Layer } from "effect"

import type { AlohaLoopConfig } from "./config.js"

/** One perceive → plan → act graph traversal per control-step. */
const GRAPH_STEPS_PER_CONTROL_STEP = 3

export const runAlohaLoop = (config: AlohaLoopConfig) =>
  Effect.gen(function* () {
    const { graph } = makeManipulatorGraph({ maxGraphSteps: config.maxGraphSteps })

    yield* runEpisodes(
      {
        maxHz: config.maxHz,
        numEpisodes: config.numEpisodes,
        maxEpisodeSteps: config.maxEpisodeSteps,
      },
      () =>
        graph.run(initialManipulatorState(), GRAPH_STEPS_PER_CONTROL_STEP).pipe(Effect.asVoid),
    )
  })

export const makeAlohaLoopLayer = (config: AlohaLoopConfig) => {
  const policyClientLayer = makePolicyClientLayer({
    host: config.host,
    port: config.port,
    apiKey: config.apiKey,
  })

  const brokerLayer = makeActionChunkBrokerLayer({
    actionHorizon: config.actionHorizon,
    actionDim: config.actionDim,
  })

  const worldLayer = makeMockWorldLayer({ maxSteps: config.mockMaxSteps })

  const subscriberLayer = makeLoggingSubscriberLayer((message) => {
    console.log(`[aloha-loop] ${message}`)
  })

  return Layer.mergeAll(worldLayer, subscriberLayer, brokerLayer).pipe(
    Layer.provideMerge(policyClientLayer),
  )
}
