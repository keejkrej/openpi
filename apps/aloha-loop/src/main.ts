import { BunRuntime } from "@effect/platform-bun"
import { AlohaLoopConfig, makeAlohaLoopLayer, runAlohaLoop } from "@openpi/agent-runtime"
import { Effect, Schema } from "effect"

const parseArgs = (): AlohaLoopConfig => {
  const args = Bun.argv.slice(2)
  const parsed: Record<string, string | boolean> = {}

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === undefined) continue
    if (arg.startsWith("--")) {
      const key = arg.slice(2)
      const next = args[i + 1]
      if (next === undefined || next.startsWith("--")) {
        parsed[key] = true
      } else {
        parsed[key] = next
        i++
      }
    }
  }

  const raw = {
    host: typeof parsed["host"] === "string" ? parsed["host"] : "localhost",
    port: typeof parsed["port"] === "string" ? Number(parsed["port"]) : 8000,
    apiKey: typeof parsed["api-key"] === "string" ? parsed["api-key"] : undefined,
    actionHorizon: typeof parsed["horizon"] === "string" ? Number(parsed["horizon"]) : 10,
    actionDim: typeof parsed["action-dim"] === "string" ? Number(parsed["action-dim"]) : 14,
    maxHz: typeof parsed["max-hz"] === "string" ? Number(parsed["max-hz"]) : 50,
    numEpisodes: typeof parsed["episodes"] === "string" ? Number(parsed["episodes"]) : 1,
    maxEpisodeSteps: typeof parsed["max-steps"] === "string" ? Number(parsed["max-steps"]) : 100,
    maxGraphSteps: typeof parsed["max-graph-steps"] === "string" ? Number(parsed["max-graph-steps"]) : 10_000,
    mockMaxSteps: typeof parsed["mock-steps"] === "string" ? Number(parsed["mock-steps"]) : 5,
    useMockWorld: parsed["real-env"] !== true,
  }

  return Schema.decodeSync(AlohaLoopConfig)(raw)
}

const main = Effect.gen(function* () {
  const config = parseArgs()
  console.log(
    `Starting aloha-loop host=${config.host} port=${config.port} horizon=${config.actionHorizon} mock=${config.useMockWorld}`,
  )
  yield* runAlohaLoop(config)
})

const config = parseArgs()
BunRuntime.runMain(main.pipe(Effect.provide(makeAlohaLoopLayer(config))))
