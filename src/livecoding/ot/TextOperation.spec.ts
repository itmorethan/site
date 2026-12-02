import { describe, expect, it } from 'vitest'
import { TextOperation } from './TextOperation'

function random(seed: number) {
  let state = seed
  return (max: number) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state % max
  }
}

function randomString(next: (max: number) => number, length: number): string {
  const alphabet = 'abcdefgh \n'
  return Array.from({ length }, () => alphabet[next(alphabet.length)]).join('')
}

function randomOperation(next: (max: number) => number, text: string): TextOperation {
  const operation = new TextOperation()
  let index = 0
  while (index < text.length) {
    const length = 1 + next(text.length - index)
    const kind = next(3)
    if (kind === 0) operation.retain(length)
    else if (kind === 1) operation.delete(length)
    else operation.insert(randomString(next, 1 + next(4))).retain(length)
    index += length
  }
  if (next(2) === 0) operation.insert(randomString(next, 1 + next(4)))
  return operation
}

describe('TextOperation', () => {
  it('applies the wire format', () => {
    expect(TextOperation.fromWire([2, 'XY', -1, 2]).apply('abcde')).toBe('abXYde')
  })

  it('converges after transformation', () => {
    const next = random(42)
    for (let n = 0; n < 2000; n++) {
      const text = randomString(next, next(20))
      const a = randomOperation(next, text)
      const b = randomOperation(next, text)
      const [aPrime, bPrime] = TextOperation.transform(a, b)
      expect(bPrime.apply(a.apply(text))).toBe(aPrime.apply(b.apply(text)))
    }
  })

  it('composes like sequential application', () => {
    const next = random(7)
    for (let n = 0; n < 2000; n++) {
      const text = randomString(next, next(20))
      const a = randomOperation(next, text)
      const b = randomOperation(next, a.apply(text))
      expect(a.compose(b).apply(text)).toBe(b.apply(a.apply(text)))
    }
  })

  it('normalizes like the server', () => {
    expect(TextOperation.fromWire([1, 2, -1, 'a', -2, 'b']).ops).toEqual([3, 'ab', -3])
  })
})
