import { describe, expect, test } from "bun:test"
import { Effect } from "effect"

import { compileGraph, END, type GraphEnd } from "./graph.js"

interface CounterState {
  count: number
  done: boolean
}

describe("compileGraph", () => {
  test("runs nodes and routes until END", async () => {
    const graph = compileGraph<CounterState, never, never>({
      name: "counter",
      entry: "increment",
      nodes: {
        increment: (state) =>
          Effect.succeed({
            ...state,
            count: state.count + 1,
            done: state.count + 1 >= 3,
          }),
      },
      route: (state) => (state.done ? END : "increment"),
    })

    const final = await Effect.runPromise(graph.run({ count: 0, done: false }, 10))
    expect(final.count).toBe(3)
    expect(final.done).toBe(true)
  })
})
