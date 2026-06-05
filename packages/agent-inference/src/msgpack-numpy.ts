import { decode, encode } from "@msgpack/msgpack"

import { decodeNdArray, encodeNdArray, type NdArrayWire } from "@openpi/agent-domain"

type WireValue = unknown

const isNdArrayWire = (value: unknown): value is NdArrayWire =>
  typeof value === "object" &&
  value !== null &&
  "__ndarray__" in value &&
  (value as NdArrayWire).__ndarray__ === true

const isNpGenericWire = (value: unknown): value is { __npgeneric__: true; data: unknown; dtype: string } =>
  typeof value === "object" && value !== null && "__npgeneric__" in value

const packValue = (value: WireValue): WireValue => {
  if (value instanceof Float32Array || value instanceof Uint8Array || value instanceof Int32Array) {
    return encodeNdArray(value)
  }
  if (Array.isArray(value)) {
    return value.map(packValue)
  }
  if (typeof value === "object" && value !== null && !(value instanceof Uint8Array)) {
    const out: Record<string, WireValue> = {}
    for (const [key, child] of Object.entries(value)) {
      out[key] = packValue(child)
    }
    return out
  }
  return value
}

const unpackValue = (value: WireValue): WireValue => {
  if (isNdArrayWire(value)) {
    return decodeNdArray(value)
  }
  if (isNpGenericWire(value)) {
    return value.data
  }
  if (Array.isArray(value)) {
    return value.map(unpackValue)
  }
  if (typeof value === "object" && value !== null) {
    const out: Record<string, WireValue> = {}
    for (const [key, child] of Object.entries(value)) {
      out[key] = unpackValue(child)
    }
    return out
  }
  return value
}

export const encodeMsgpack = (value: WireValue): Uint8Array => {
  const packed = packValue(value)
  return encode(packed)
}

export const decodeMsgpack = (bytes: Uint8Array): WireValue => {
  const decoded = decode(bytes) as WireValue
  return unpackValue(decoded)
}
