/** A component of the wire format: a positive number retains, a negative deletes, a string inserts. */
export type WireComponent = number | string
export type WireOperation = WireComponent[]

const isRetain = (c: WireComponent): c is number => typeof c === 'number' && c > 0
const isDelete = (c: WireComponent): c is number => typeof c === 'number' && c < 0
const isInsert = (c: WireComponent): c is string => typeof c === 'string'

/**
 * Operation on a plain text in the format of ot.js. Lengths are counted in UTF-16 code units,
 * the same as in JavaScript strings, CodeMirror and the server.
 */
export class TextOperation {
  readonly ops: WireOperation = []
  baseLength = 0
  targetLength = 0

  static fromWire(ops: WireOperation): TextOperation {
    const operation = new TextOperation()
    for (const op of ops) {
      if (isRetain(op)) operation.retain(op)
      else if (isDelete(op)) operation.delete(-op)
      else if (isInsert(op)) operation.insert(op)
      else throw new Error('Invalid operation component')
    }
    return operation
  }

  retain(n: number): this {
    if (n <= 0) return this
    this.baseLength += n
    this.targetLength += n
    const last = this.ops.length - 1
    if (last >= 0 && isRetain(this.ops[last])) this.ops[last] = (this.ops[last]) + n
    else this.ops.push(n)
    return this
  }

  insert(text: string): this {
    if (text === '') return this
    this.targetLength += text.length
    const ops = this.ops
    const last = ops.length - 1
    if (last >= 0 && isInsert(ops[last])) {
      ops[last] = (ops[last]) + text
    } else if (last >= 0 && isDelete(ops[last])) {
      if (last >= 1 && isInsert(ops[last - 1])) ops[last - 1] = (ops[last - 1] as string) + text
      else ops.splice(last, 0, text)
    } else {
      ops.push(text)
    }
    return this
  }

  delete(n: number): this {
    if (n <= 0) return this
    this.baseLength += n
    const last = this.ops.length - 1
    if (last >= 0 && isDelete(this.ops[last])) this.ops[last] = (this.ops[last]) - n
    else this.ops.push(-n)
    return this
  }

  isNoop(): boolean {
    return this.ops.length === 0 || (this.ops.length === 1 && isRetain(this.ops[0]))
  }

  apply(text: string): string {
    if (text.length !== this.baseLength) throw new Error('The operation does not match the document length')
    let result = ''
    let index = 0
    for (const op of this.ops) {
      if (isRetain(op)) {
        result += text.slice(index, index + op)
        index += op
      } else if (isInsert(op)) {
        result += op
      } else {
        index -= op
      }
    }
    return result
  }

  compose(other: TextOperation): TextOperation {
    if (this.targetLength !== other.baseLength) throw new Error('The operations can not be composed')
    const result = new TextOperation()
    const a = [...this.ops]
    const b = [...other.ops]
    let i = 0
    let j = 0
    let x = a[i++]
    let y = b[j++]
    for (;;) {
      if (x === undefined && y === undefined) break
      // Not the type guard: it would narrow every number out of `x`.
      if (typeof x === 'number' && x < 0) {
        result.delete(-x)
        x = a[i++]
        continue
      }
      if (y !== undefined && isInsert(y)) {
        result.insert(y)
        y = b[j++]
        continue
      }
      if (x === undefined || y === undefined) throw new Error('The operations can not be composed')

      if (isRetain(x) && isRetain(y)) {
        if (x > y) {
          result.retain(y)
          x -= y
          y = b[j++]
        } else if (x === y) {
          result.retain(x)
          x = a[i++]
          y = b[j++]
        } else {
          result.retain(x)
          y -= x
          x = a[i++]
        }
      } else if (isInsert(x) && isDelete(y)) {
        if (x.length > -y) {
          x = x.slice(-y)
          y = b[j++]
        } else if (x.length === -y) {
          x = a[i++]
          y = b[j++]
        } else {
          y += x.length
          x = a[i++]
        }
      } else if (isInsert(x) && isRetain(y)) {
        if (x.length > y) {
          result.insert(x.slice(0, y))
          x = x.slice(y)
          y = b[j++]
        } else if (x.length === y) {
          result.insert(x)
          x = a[i++]
          y = b[j++]
        } else {
          result.insert(x)
          y -= x.length
          x = a[i++]
        }
      } else if (isRetain(x) && isDelete(y)) {
        if (x > -y) {
          result.delete(-y)
          x += y
          y = b[j++]
        } else if (x === -y) {
          result.delete(-y)
          x = a[i++]
          y = b[j++]
        } else {
          result.delete(x)
          y += x
          x = a[i++]
        }
      }
    }
    return result
  }

  /** Returns [a', b'] such that b'(a(doc)) == a'(b(doc)). */
  static transform(a: TextOperation, b: TextOperation): [TextOperation, TextOperation] {
    if (a.baseLength !== b.baseLength) throw new Error('The operations can not be transformed')
    const aPrime = new TextOperation()
    const bPrime = new TextOperation()
    const ops1 = [...a.ops]
    const ops2 = [...b.ops]
    let i = 0
    let j = 0
    let x = ops1[i++]
    let y = ops2[j++]
    for (;;) {
      if (x === undefined && y === undefined) break
      if (x !== undefined && isInsert(x)) {
        aPrime.insert(x)
        bPrime.retain(x.length)
        x = ops1[i++]
        continue
      }
      if (y !== undefined && isInsert(y)) {
        aPrime.retain(y.length)
        bPrime.insert(y)
        y = ops2[j++]
        continue
      }
      if (x === undefined || y === undefined) throw new Error('The operations can not be transformed')

      let min: number
      if (isRetain(x) && isRetain(y)) {
        if (x > y) {
          min = y
          x -= y
          y = ops2[j++]
        } else if (x === y) {
          min = y
          x = ops1[i++]
          y = ops2[j++]
        } else {
          min = x
          y -= x
          x = ops1[i++]
        }
        aPrime.retain(min)
        bPrime.retain(min)
      } else if (isDelete(x) && isDelete(y)) {
        if (-x > -y) {
          x -= y
          y = ops2[j++]
        } else if (x === y) {
          x = ops1[i++]
          y = ops2[j++]
        } else {
          y -= x
          x = ops1[i++]
        }
      } else if (isDelete(x) && isRetain(y)) {
        if (-x > y) {
          min = y
          x += y
          y = ops2[j++]
        } else if (-x === y) {
          min = y
          x = ops1[i++]
          y = ops2[j++]
        } else {
          min = -x
          y += x
          x = ops1[i++]
        }
        aPrime.delete(min)
      } else if (isRetain(x) && isDelete(y)) {
        if (x > -y) {
          min = -y
          x += y
          y = ops2[j++]
        } else if (x === -y) {
          min = x
          x = ops1[i++]
          y = ops2[j++]
        } else {
          min = x
          y += x
          x = ops1[i++]
        }
        bPrime.delete(min)
      }
    }
    return [aPrime, bPrime]
  }

  /** Moves a position of a cursor over this operation. */
  transformIndex(index: number): number {
    let newIndex = index
    let remaining = index
    for (const op of this.ops) {
      // Plain typeof checks: the negative branch of the `isRetain` guard would narrow deletes to `never`.
      if (typeof op === 'string') {
        newIndex += op.length
      } else if (op > 0) {
        remaining -= op
      } else {
        newIndex -= Math.min(remaining, -op)
        remaining += op
      }
      if (remaining < 0) break
    }
    return newIndex
  }
}
