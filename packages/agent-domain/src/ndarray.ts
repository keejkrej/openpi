import { Schema } from "effect"

/** Wire representation of a numpy ndarray (msgpack_numpy.py). */
export const NdArrayWire = Schema.Struct({
  __ndarray__: Schema.Literal(true),
  data: Schema.Uint8ArrayFromSelf,
  dtype: Schema.String,
  shape: Schema.Array(Schema.Number),
})

export type NdArrayWire = typeof NdArrayWire.Type

/** Decode an ndarray wire leaf into a typed array view. */
export const decodeNdArray = (wire: NdArrayWire): Float32Array | Uint8Array | Int32Array => {
  const { data, dtype, shape } = wire
  const numel = shape.reduce((a, b) => a * b, 1)
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)

  if (dtype.includes("float32") || dtype === "|f4" || dtype.endsWith("f4")) {
    return new Float32Array(buffer, 0, numel)
  }
  if (dtype.includes("uint8") || dtype === "|u1" || dtype.endsWith("u1")) {
    return new Uint8Array(buffer, 0, numel)
  }
  if (dtype.includes("int32") || dtype === "|i4" || dtype.endsWith("i4")) {
    return new Int32Array(buffer, 0, numel)
  }
  if (dtype.includes("float64") || dtype.endsWith("f8")) {
    return new Float32Array(new Float64Array(buffer, 0, numel))
  }
  if (dtype.includes("bool") || dtype === "|b1") {
    return new Uint8Array(buffer, 0, numel)
  }

  return new Float32Array(buffer, 0, numel)
}

/** Encode a typed array as an ndarray wire leaf. */
export const encodeNdArray = (
  array: Float32Array | Uint8Array | Int32Array,
  shape?: ReadonlyArray<number>,
): NdArrayWire => {
  const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
  let dtype = "|f4"
  if (array instanceof Uint8Array) dtype = "|u1"
  if (array instanceof Int32Array) dtype = "|i4"

  const resolvedShape = shape ?? inferShape(array)

  return {
    __ndarray__: true,
    data: bytes,
    dtype,
    shape: [...resolvedShape],
  }
}

const inferShape = (array: Float32Array | Uint8Array | Int32Array): ReadonlyArray<number> => {
  if (array instanceof Uint8Array && array.length === 3 * 224 * 224) {
    return [3, 224, 224]
  }
  if (array instanceof Float32Array && array.length === 14) {
    return [14]
  }
  if (array instanceof Float32Array && array.length % 14 === 0) {
    return [array.length / 14, 14]
  }
  return [array.length]
}
