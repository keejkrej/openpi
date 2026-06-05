import { Effect, Option, Ref, SubscriptionRef } from "effect"

export type GraphEnd = null
export const END: GraphEnd = null

export type GraphNode<S, E, R> = (state: S) => Effect.Effect<S, E, R>

export interface GraphDefinition<S, E, R> {
  readonly name: string
  readonly nodes: Readonly<Record<string, GraphNode<S, E, R>>>
  readonly entry: string
  readonly route: (state: S, from: string) => string | GraphEnd
}

export interface CompiledGraph<S, E, R> {
  readonly name: string
  readonly run: (initial: S, maxSteps: number) => Effect.Effect<S, E, R>
  readonly runWithRef: (
    initial: S,
    maxSteps: number,
  ) => Effect.Effect<{ state: S; ref: SubscriptionRef.SubscriptionRef<S> }, E, R>
}

export const compileGraph = <S, E, R>(definition: GraphDefinition<S, E, R>): CompiledGraph<S, E, R> => {
  const runWithRef = (initial: S, maxSteps: number) =>
    Effect.gen(function* () {
      const ref = yield* SubscriptionRef.make(initial)
      let currentNode: string | GraphEnd = definition.entry

      for (let step = 0; step < maxSteps; step++) {
        if (currentNode === END) break

        const node = definition.nodes[currentNode]
        if (node === undefined) {
          return yield* Effect.fail(new Error(`Unknown graph node: ${currentNode}`) as E)
        }

        const state = yield* SubscriptionRef.get(ref)
        const nextState = yield* node(state)
        yield* SubscriptionRef.set(ref, nextState)

        const routed = definition.route(nextState, currentNode)
        if (routed === END) break
        currentNode = routed
      }

      const state = yield* SubscriptionRef.get(ref)
      return { state, ref }
    })

  return {
    name: definition.name,
    run: (initial, maxSteps) => runWithRef(initial, maxSteps).pipe(Effect.map(({ state }) => state)),
    runWithRef,
  }
}

export const makeCheckpointStore = <S>() =>
  Effect.gen(function* () {
    const store = yield* Ref.make(new Map<string, S>())
    return {
      save: (threadId: string, state: S) => Ref.update(store, (map) => new Map(map).set(threadId, state)),
      load: (threadId: string) =>
        Ref.get(store).pipe(Effect.map((map) => Option.fromNullable(map.get(threadId)))),
    }
  })
