import { describe, test, expect } from '@jest/globals'

import { solvePath } from '../pathwalker.js'
const L = (...rows) => rows

describe('Valid maps', () => {
    test('A basic example (example 1)', () => {
        const lines = L(
            '  @---A---+  ',
            '          |  ',
            '  x-B-+   C  ',
            '      |   |  ',
            '      +---+  '
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ACB')
        expect(path).toBe('@---A---+|C|+---+|+-B-x')
    })

    test('A basic example (example 2)', () => {
        const lines = L('  @  ', '  |  ', '  A  ', '  |  ', '  +--B--x')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('AB')
        expect(path).toBe('@|A|+--B--x')
    })

    test('Go straight through intersections - under (example 1)', () => {
        const lines = L(
            '  @',
            '  | +-C--+',
            '  A |    |',
            '  +---B--+',
            '    |      x',
            '    |      |',
            '    +---D--+'
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ABCD')
        expect(path).toBe('@|A+---B--+|+--C-+|-||+---D--+|x')
    })

    test('Go straight through intersections - under (example 2)', () => {
        const lines = L(
            '    ',
            '              ++',
            '              ||',
            '  @---A------------+  ',
            '              ||   |  ',
            '              ||   C  ',
            '         xD---+|   |  ',
            '               +---+  '
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ACD')
        expect(path).toBe('@---A------------+|C|+---+|||-|++|-||+---Dx')
    })

    test('Go straight through intersections - over', () => {
        const lines = L(
            '  @',
            '  | +-C--+',
            '  A |    |',
            '  +-|-B--+',
            '    |      x',
            '    |      |',
            '    +---D--+'
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ABCD')
        expect(path).toBe('@|A+-|-B--+|+--C-+||||+---D--+|x')
    })

    test('Letters may be found on turns (example 1)', () => {
        const lines = L('  @---A---+', '          |', '  x-B-+   |', '      |   |', '      +---C')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ACB')
        expect(path).toBe('@---A---+|||C---+|+-B-x')
    })

    test('Letters may be found on turns (example 2)', () => {
        const lines = L('  @---A---B', '          |', '  x-F-E   |', '      |   |', '      D---C')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ABCDEF')
        expect(path).toBe('@---A---B|||C---D|E-F-x')
    })

    test('Do not collect a letter from the same location twice', () => {
        const lines = L(
            '     +-O-N-+',
            '     |     |',
            '     |   +-I-+',
            ' @-G-O-+ | | |',
            '     | | +-+ E',
            '     +-+     S',
            '             |',
            '             x'
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('GOONIES')
        expect(path).toBe('@-G-O-+|+-+|O||+-O-N-+|I|+-+|+-I-+|ES|x')
    })

    test('Keep direction, even in a compact space (example 1)', () => {
        const lines = L(' +-L-+', ' |  +A-+', '@B+ ++ H', ' ++    x')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('BLAH')
        expect(path).toBe('@B+++B|+-L-+A+++A-+Hx')
    })

    test('Keep direction, even in a compact space (example 2)', () => {
        const lines = L(
            '  @---A----+',
            '           |',
            '           |',
            '          ++',
            '          V',
            '          x '
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('AV')
        expect(path).toBe('@---A----+||++Vx')
    })

    test('Keep direction, even in a compact space (example 3)', () => {
        const lines = L('  @---A---+  ', '    +---B-+  ', '    +-C-------D-----x')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ABCD')
        expect(path).toBe('@---A---++-B---++-C-------D-----x')
    })

    test('Ignore stuff after end of path (example 1)', () => {
        const lines = L('  @-A--+', '       |', '       +-B--x-C--D')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('AB')
        expect(path).toBe('@-A--+|+-B--x')
    })

    test('Ignore stuff after end of path (example 2)', () => {
        const lines = L('@-A-x---x')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('A')
        expect(path).toBe('@-A-x')
    })

    test('Path ended close to earlier path', () => {
        const lines = L(
            '  @---A---+  ',
            '      x   |  ',
            '      |   C  ',
            '      |   |  ',
            '      +---+  '
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('AC')
        expect(path).toBe('@---A---+|C|+---+||x')
    })

    test('Complex map', () => {
        const lines = L(
            '  @---A---+  ',
            '          | ',
            '          C  ',
            '          |  ',
            '          +------+',
            '                 |',
            '            G-----------+   x',
            '            |    |      |   H',
            '            +----S      |   |',
            '                        +----+',
            '                            || ',
            '                            ||',
            '                            ++'
        )
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('ACSGH')
        expect(path).toBe('@---A---+|C|+------+|-|S----+|G-----------+||+----+||++||-|Hx')
    })
})

describe('Invalid maps', () => {
    test('Missing start character', () => {
        const lines = L('     -A---+', '          |', '  x-B-+   C', '      |   |', '      +---+')
        expect(() => solvePath(lines)).toThrow('Start character @ not found')
    })

    test('Missing end character', () => {
        const lines = L('   @--A---+', '          |', '    B-+   C', '      |   |', '      +---+')
        expect(() => solvePath(lines)).toThrow('Missing end character')
    })

    test('Multiple starts (example 1)', () => {
        const lines = L('   @--A-@-+', '          |', '  x-B-+   C', '      |   |', '      +---+')
        expect(() => solvePath(lines)).toThrow('Multiple start characters @ found')
    })

    test('Multiple starts (example 2)', () => {
        const lines = L('   @--A---+', '          |', '          C', '          x', '      @-B-+')
        expect(() => solvePath(lines)).toThrow('Multiple start characters @ found')
    })

    test('Multiple starts (example 3)', () => {
        const lines = L('   @--A--x', '', '  x-B-+', '      |', '      @')
        expect(() => solvePath(lines)).toThrow('Multiple start characters @ found')
    })

    test('Dont allow going through start again', () => {
        const lines = L(
            'x',
            'E ',
            '|',
            '@---A---+  ',
            '|       |  ',
            'W       C  ',
            '|       |  ',
            '+-------+  '
        )
        expect(() => solvePath(lines)).toThrow('Multiple starting paths')
    })

    test('Fork in path (example 1)', () => {
        const lines = L(
            '        x-B',
            '          |',
            '   @--A---+',
            '          |',
            '     x+   C',
            '      |   |',
            '      +---+'
        )
        expect(() => solvePath(lines)).toThrow(/Fork at/)
    })

    test('Fork in path (example 2)', () => {
        const lines = L(
            '    @---A---+     ',
            '            |     ',
            '  x---B-+   X     ',
            '        |   |     ',
            '    +---+---+     ',
            '    |             ',
            '    C---D---x     '
        )
        expect(() => solvePath(lines)).toThrow(/Fork at/)
    })

    test('Fork in path (example 3)', () => {
        const lines = L(
            '@---A---+   ',
            '        |   ',
            '    x---+---x',
            '        |   ',
            '        x   '
        )
        expect(() => solvePath(lines)).toThrow(/Fork at/)
    })

    test('Fork in path (example 4)', () => {
        const lines = L(
            '@---A---+   ',
            '        |   ',
            '    x---B---x',
            '        |   ',
            '        x   '
        )
        expect(() => solvePath(lines)).toThrow(/Fork at/)
    })

    test('Fork in path (example 5)', () => {
        const lines = L(
            '  @---A---+  ',
            '          |  ',
            '  x-B-+   C  ',
            '      |   |  ',
            '      +---+N'
        )
        expect(() => solvePath(lines)).toThrow(/Fork at/)
    })

    test('Broken path (example 1)', () => {
        const lines = L('   @--A-+', '        |', '          ', '        B-x')
        expect(() => solvePath(lines)).toThrow(/Broken path/)
    })

    test('Broken path (example 2)', () => {
        const lines = L('@-|-x')
        expect(() => solvePath(lines)).toThrow(/Broken path/)
    })

    test('Multiple starting paths (example 1)', () => {
        const lines = L('x-B-@-A-x')
        expect(() => solvePath(lines)).toThrow('Multiple starting paths')
    })

    test('Multiple starting paths (example 2)', () => {
        const lines = L('  @-A---x', '  |', '  |', '  B', '  x')
        expect(() => solvePath(lines)).toThrow('Multiple starting paths')
    })

    test('Fake turn', () => {
        const lines = L('  @-A-+-B-x')
        expect(() => solvePath(lines)).toThrow(/Fake turn/)
    })

    test('Invalid character (example 1)', () => {
        const lines = L('@-A?-x')
        expect(() => solvePath(lines)).toThrow(/Invalid character:/)
    })

    test('Invalid character (example 2)', () => {
        const lines = L(
            '  @---A--.-+  ',
            '           |  ',
            '   x-B-+   C  ',
            '       |   |  ',
            '       +----+  '
        )
        expect(() => solvePath(lines)).toThrow(/Invalid character/)
    })

    test('Wrong direction character', () => {
        const lines = L(
            '  @---A--|-+  ',
            '           |  ',
            '   x-B-+   C  ',
            '       |   |  ',
            '       +----+  '
        )
        expect(() => solvePath(lines)).toThrow(/Broken path/)
    })

    test('No valid turn', () => {
        const lines = L('  @-A  ', '       ', '  x    ')
        expect(() => solvePath(lines)).toThrow(/No valid turn/)
    })

    test('Wrong character after direction switch', () => {
        const lines = L(
            '  @---A---+  ',
            '          -  ',
            '  x-B-+   C  ',
            '      |   |  ',
            '      +---+  '
        )
        expect(() => solvePath(lines)).toThrow(/No valid turn/)
    })

    test('Small characters', () => {
        const lines = L(
            '  @---a----+  ',
            '           |  ',
            '   x-B-+   C  ',
            '       |   |  ',
            '       +----+  '
        )
        expect(() => solvePath(lines)).toThrow(/Invalid character/)
    })
})

describe('Edge cases', () => {
    test('Map contains only a single letter', () => {
        const map = ['K']
        expect(() => solvePath(map)).toThrow('Start character @ not found')
    })

    test('Map contains only start character without end', () => {
        const map = ['@']
        expect(() => solvePath(map)).toThrow('Missing end character')
    })

    test('Map contains only end character', () => {
        const map = ['x']
        expect(() => solvePath(map)).toThrow('Start character @ not found')
    })

    test('Mini path', () => {
        const lines = L('@Ax')
        const { letters, path } = solvePath(lines)
        expect(letters).toBe('A')
        expect(path).toBe('@Ax')
    })

    test('Path with no letters (example 1)', () => {
        const lines = L('@-----x')
        expect(() => solvePath(lines)).toThrow('No letters collected')
    })

    test('Path with no letters (example 2)', () => {
        const lines = L('@x')
        expect(() => solvePath(lines)).toThrow('No letters collected')
    })

    test('Capital X instead of a small x for the end of the path', () => {
        const lines = L('@---A---C-V--X')
        expect(() => solvePath(lines)).toThrow('Missing end character')
    })
})
