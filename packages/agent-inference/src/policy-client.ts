import { PolicyInferenceError } from "@openpi/agent-domain"
import { Context, Effect, Layer } from "effect"

import { decodeMsgpack, encodeMsgpack } from "./msgpack-numpy.js"

export type WireDict = Record<string, unknown>

export interface PolicyClientConfig {
  readonly host: string
  readonly port?: number | undefined
  readonly apiKey?: string | undefined
  readonly connectTimeoutMs?: number | undefined
}

export class PolicyClient extends Context.Tag("@openpi/PolicyClient")<
  PolicyClient,
  {
    readonly metadata: Record<string, unknown>
    readonly infer: (observation: WireDict) => Effect.Effect<WireDict, PolicyInferenceError>
    readonly reset: () => Effect.Effect<void>
  }
>() {}

const buildUri = (config: PolicyClientConfig): string => {
  if (config.host.startsWith("ws://") || config.host.startsWith("wss://")) {
    return config.port !== undefined ? `${config.host}:${config.port}` : config.host
  }
  const port = config.port ?? 8000
  return `ws://${config.host}:${port}`
}

const waitForOpen = (ws: WebSocket, timeoutMs: number): Effect.Effect<void, PolicyInferenceError> =>
  Effect.async<void, PolicyInferenceError>((resume) => {
    const timer = setTimeout(() => {
      ws.close()
      resume(Effect.fail(new PolicyInferenceError({ reason: "WebSocket connection timed out" })))
    }, timeoutMs)

    ws.addEventListener("open", () => {
      clearTimeout(timer)
      resume(Effect.succeed(void 0))
    })

    ws.addEventListener("error", () => {
      clearTimeout(timer)
      resume(Effect.fail(new PolicyInferenceError({ reason: "WebSocket connection failed" })))
    })

    return Effect.sync(() => clearTimeout(timer))
  })

const recvBinary = (ws: WebSocket): Effect.Effect<Uint8Array, PolicyInferenceError> =>
  Effect.async<Uint8Array, PolicyInferenceError>((resume) => {
    const onMessage = (event: MessageEvent) => {
      ws.removeEventListener("message", onMessage)
      if (typeof event.data === "string") {
        resume(Effect.fail(new PolicyInferenceError({ reason: event.data })))
        return
      }
      if (event.data instanceof ArrayBuffer) {
        resume(Effect.succeed(new Uint8Array(event.data)))
        return
      }
      if (event.data instanceof Uint8Array) {
        resume(Effect.succeed(event.data))
        return
      }
      resume(Effect.fail(new PolicyInferenceError({ reason: "Unexpected websocket message type" })))
    }
    ws.addEventListener("message", onMessage)
    return Effect.sync(() => ws.removeEventListener("message", onMessage))
  })

const sendBinary = (ws: WebSocket, data: Uint8Array): Effect.Effect<void, PolicyInferenceError> =>
  Effect.try({
    try: () => {
      ws.send(data)
    },
    catch: (cause) =>
      new PolicyInferenceError({
        reason: `Failed to send websocket message: ${String(cause)}`,
      }),
  })

interface ActiveConnection {
  readonly ws: WebSocket
  readonly metadata: Record<string, unknown>
}

const connect = (config: PolicyClientConfig): Effect.Effect<ActiveConnection, PolicyInferenceError> =>
  Effect.gen(function* () {
    const uri = buildUri(config)
    const headers: Record<string, string> = {}
    if (config.apiKey !== undefined) {
      headers["Authorization"] = `Api-Key ${config.apiKey}`
    }

    const ws = new WebSocket(uri, { headers } as unknown as string[])
    yield* waitForOpen(ws, config.connectTimeoutMs ?? 30_000)

    const metadataBytes = yield* recvBinary(ws)
    const metadata = decodeMsgpack(metadataBytes) as Record<string, unknown>

    return { ws, metadata }
  })

export const makePolicyClientLayer = (config: PolicyClientConfig): Layer.Layer<PolicyClient, PolicyInferenceError> =>
  Layer.scoped(
    PolicyClient,
    Effect.gen(function* () {
      const connection = yield* connect(config)
      const { ws, metadata } = connection

      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
            ws.close()
          }
        }),
      )

      const infer = (observation: WireDict): Effect.Effect<WireDict, PolicyInferenceError> =>
        Effect.gen(function* () {
          yield* sendBinary(ws, encodeMsgpack(observation))
          const responseBytes = yield* recvBinary(ws)
          return decodeMsgpack(responseBytes) as WireDict
        })

      return PolicyClient.of({
        metadata,
        infer,
        reset: () => Effect.void,
      })
    }),
  )
