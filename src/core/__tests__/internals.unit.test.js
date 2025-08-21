import { describe, test, expect } from '@jest/globals'
import { solvePath, __internals, ERRORS } from '../pathwalker.js'

const {
    nextCell,
    createCellReader,
    charSupportsDirection,
    canGoStraightThroughCross,
    canMoveForward,
    canTurnInto,
    hasPlusAhead,
    initialDirection,
    ensureSingleStartAndSomeEnd,
    turnDirectionsOf
} = __internals

describe('nextCell()', () => {
    test('moves one step in each direction', () => {
        expect(nextCell(5, 7, 'U')).toEqual({ row: 4, col: 7 })
        expect(nextCell(5, 7, 'R')).toEqual({ row: 5, col: 8 })
        expect(nextCell(5, 7, 'D')).toEqual({ row: 6, col: 7 })
        expect(nextCell(5, 7, 'L')).toEqual({ row: 5, col: 6 })
    })
})

describe('createCellReader()', () => {
    test('is bounds-safe and supports jagged rows', () => {
        const lines = ['AB', 'C']
        const charAt = createCellReader(lines)

        expect(charAt(0, 0)).toBe('A')
        expect(charAt(0, 1)).toBe('B')
        expect(charAt(1, 0)).toBe('C')

        // out of bounds - space
        expect(charAt(-1, 0)).toBe(' ')
        expect(charAt(2, 0)).toBe(' ')
        expect(charAt(1, 1)).toBe(' ')
    })
})

describe('charSupportsDirection()', () => {
    test('neutral cells (letters/@/x/+) accept any direction', () => {
        expect(charSupportsDirection('A', 'U')).toBe(true)
        expect(charSupportsDirection('+', 'L')).toBe(true)
        expect(charSupportsDirection('@', 'R')).toBe(true)
        expect(charSupportsDirection('x', 'D')).toBe(true)
    })

    test("'-' only horizontal; '|' only vertical", () => {
        expect(charSupportsDirection('-', 'L')).toBe(true)
        expect(charSupportsDirection('-', 'U')).toBe(false)
        expect(charSupportsDirection('|', 'U')).toBe(true)
        expect(charSupportsDirection('|', 'R')).toBe(false)
    })

    test('space never supports entry', () => {
        expect(charSupportsDirection(' ', 'R')).toBe(false)
    })
})

describe('canGoStraightThroughCross()', () => {
    test('allows horizontal over/under across a vertical bar with vertical continuity', () => {
        const lines = [
            '  |  ', // row 0, col 2 = '|'
            '--|--', // row 1, col 2 = '|'  (left/right are '-')
            '  |  ' // row 2, col 2 = '|'
        ]
        const charAt = createCellReader(lines)

        // From row1,col1 going right, the "next" is row1,col2 which is '|'
        expect(canGoStraightThroughCross(charAt, 1, 2, 'R')).toBe(true)
        expect(canGoStraightThroughCross(charAt, 1, 2, 'L')).toBe(true)
    })

    test('rejects when continuity is missing', () => {
        const lines = ['     ', '--|--', '     ']
        const charAt = createCellReader(lines)
        expect(canGoStraightThroughCross(charAt, 1, 2, 'R')).toBe(false)
    })
})

describe('canMoveForward()', () => {
    test('normal forward on compatible cell', () => {
        const lines = ['@-x']
        const charAt = createCellReader(lines)
        // from start '@' (0,0) initial step is to (0,1) '-', then forward to (0,2) 'x'
        expect(canMoveForward(charAt, 0, 1, 'R')).toBe(true)
    })

    test('forward allowed via over/under crossing', () => {
        const lines = ['   |    ', '@-A|+-x ', '   |    ']
        const charAt = createCellReader(lines)
        // At A (row1,col2), moving right: next is '|' at (1,3) with vertical continuity,
        // and the far side is '+' so forward is allowed (straight-through).
        expect(canMoveForward(charAt, 1, 2, 'R')).toBe(true)
    })
})

describe('canTurnInto()', () => {
    test('turn validity is local (no over/under)', () => {
        const lines = [' | ', '-+-', ' | ']
        const charAt = createCellReader(lines)
        // at center (1,1), turning up/down and left/right are all locally valid
        expect(canTurnInto(charAt, 1, 1, 'U')).toBe(true)
        expect(canTurnInto(charAt, 1, 1, 'D')).toBe(true)
        expect(canTurnInto(charAt, 1, 1, 'L')).toBe(true)
        expect(canTurnInto(charAt, 1, 1, 'R')).toBe(true)
    })

    test('invalid when the neighbor does not support that axis', () => {
        const lines = ['   ', '| |', '   ']
        const charAt = createCellReader(lines)
        // center (1,1) is space; turning left/right hits ' ' - invalid
        expect(canTurnInto(charAt, 1, 1, 'L')).toBe(false)
        expect(canTurnInto(charAt, 1, 1, 'R')).toBe(false)
    })
})

describe('hasPlusAhead()', () => {
    test('true when plus is straight ahead (with over/under allowed)', () => {
        const lines = ['   |    ', '@-A|+-x ', '   |    ']
        const charAt = createCellReader(lines)
        // From 'A' (1,2) to the right: the next is '|' but we can cross; then '+' ahead
        expect(hasPlusAhead(charAt, 1, 2, 'R', 20)).toBe(true)
    })

    test('false when path ends or space encountered before +', () => {
        const lines = ['@-Ax']
        const charAt = createCellReader(lines)
        // From 'A' (0,2) to right: next is 'x' → no plus ahead
        expect(hasPlusAhead(charAt, 0, 2, 'R', 10)).toBe(false)
    })
})

describe('ensureSingleStartAndSomeEnd()', () => {
    test('returns start position when exactly one "@" and at least one "x"', () => {
        const start = ensureSingleStartAndSomeEnd([' @-x '])
        expect(start).toEqual({ row: 0, col: 1 })
    })

    test('throws when missing start / multiple starts / missing end', () => {
        expect(() => ensureSingleStartAndSomeEnd(['x---'])).toThrow(ERRORS.START_NOT_FOUND)
        expect(() => ensureSingleStartAndSomeEnd(['@-@-x'])).toThrow(ERRORS.MULTIPLE_STARTS)
        expect(() => ensureSingleStartAndSomeEnd(['@---'])).toThrow(ERRORS.MISSING_END)
    })
})

describe('initialDirection()', () => {
    test('picks the only valid neighbor from "@"', () => {
        const lines = [' @-x']
        const charAt = createCellReader(lines)
        const dir = initialDirection(charAt, { row: 0, col: 1 })
        expect(dir).toBe('R')
    })

    test('throws when multiple starting paths', () => {
        const lines = ['  |  ', ' -@-x', '  |  ']
        const charAt = createCellReader(lines)
        expect(() => initialDirection(charAt, { row: 1, col: 2 })).toThrow(
            ERRORS.MULTIPLE_STARTING_PATHS
        )
    })

    test('throws when no valid neighbor (broken at start)', () => {
        const lines = ['@']
        const charAt = createCellReader(lines)
        expect(() => initialDirection(charAt, { row: 0, col: 0 })).toThrow(/Broken path/)
    })
})

describe('turnDirectionsOf()', () => {
    test('returns the two possible TURN directions from the current heading', () => {
        expect(turnDirectionsOf('L')).toEqual(['U', 'D'])
        expect(turnDirectionsOf('R')).toEqual(['U', 'D'])
        expect(turnDirectionsOf('U')).toEqual(['L', 'R'])
        expect(turnDirectionsOf('D')).toEqual(['L', 'R'])
    })
})

describe('solvePath – smoke check (unit suite stays independent)', () => {
    test('mini map', () => {
        const { letters, path } = solvePath(['@Ax'])
        expect(letters).toBe('A')
        expect(path).toBe('@Ax')
    })
})
