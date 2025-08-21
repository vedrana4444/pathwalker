/**
 * core/pathwalker.js
 * --------------------
 * Walk an ASCII map from single start (@) to end (x), collect letters (A-Z),
 * and return the exact travelled path as characters.
 *
 * Valid chars: space, '@', 'x', '+', '|', '-', 'A'...'Z'
 *
 * Key rules for walking:
 *  - Only one start is allowed.
 *  - Prefer going STRAIGHT whenever possible.
 *  - Turns happen on '+' (mandatory) and on LETTERS (only if straight is impossible).
 *  - You may go STRAIGHT THROUGH real crossings ("over/under").
 *  - If 2+ legitimate ways are available at once that is a "fork" error.
 *  - On '+' with traces but no valid turn error is "No valid turn" and with no traces "Fake turn".
 *  - Stop immediately on 'x'. Everything after 'x' is ignored.
 *  - Characters completely outside the path are ignored except for the not allowed characters - that is an immediate error
 *  - Input may be jagged.
 *  - Error messages must match the specification/tests exactly.
 */

/**
 * Reading guide / mental model /quick recap
 * ------------------------------------------
 * Grid & coordinates
 * • The map is a jagged matrix of characters. We index by (row, col), 0-based.
 * • `createCellReader(lines)` returns a safe accessor that yields `' '` (space) outside bounds.
 * • `nextCell(row, col, dir)` moves one step using matrix offsets (U - up, D - down, L - left, R - right).
 *
 * State (during walking)
 * • We track current (row, col), current heading `dir`, the built `path`, collected `letters`,
 *   and a set of coordinates where we already picked a letter (to avoid double-collecting).
 *
 * Step cycle
 * 1. Read current cell, append it to 'path'. If it's a letter and we haven't collected it at
 *    this coordinate, append to 'letters'.
 * 2. If it's 'x' stop and return { letters, path } (but fail if no letters were collected at all).
 * 3. Otherwise, choose next direction:
 *    - On '+' use `decideAtPlus` (junction policy).
 *    - On a LETTER (or '@') use `decideAtLetter` (prefer straight, with fork checks).
 *    - On '-' or '|' continue straight if `canMoveForward` is true.
 * 4. Validate the next cell and advance, repeat until done. A conservative `stepLimit` guards
 *    against accidental infinite loops (although they are not really going to happen).
 *
 * Decision policies
 * • '+' (junction):
 *     – If more than one of {straight, turnA, turnB} is valid that is a "Fork error".
 *     – If exactly one turn is valid then take it.
 *     – If no turn is valid:
 *         · if there are non-space "traces" on turn neighbors that is "No valid turn"
 *         · otherwise it is a "Fake turn" (a '+' island)
 * • Letter / '@':
 *     – If straight is possible:
 *         · if both turns are also possible AND there is NO '+' ahead in the straight line it is a Fork
 *         · else prefer straight
 *     – If straight is blocked:
 *         · exactly one local turn - take it
 *         · zero - No valid turn
 *         · two - Fork
 *
 * Crossings (over/under)
 * • We allow going straight across real crossings without a '+' (e.g. `--|--` or `|--|`), but:
 *     – forward cell must be the opposite axis (`'|'` for horizontal traveler, `'-'` for vertical),
 *     – there must be continuity on that axis on both sides of the crossing,
 *     – the cell after the crossing must support continuing in the same direction.
 * • Turns never use over/under, only straight movement can cross this way.
 *
 * Validation & errors
 * • We scan the entire input for invalid characters.
 * • Exactly one '@' must exist and at least one 'x' must exist.
 * • From '@' there must be exactly one way to start, otherwise it is broken - "Multiple start characters @ found".
 * • Errors thrown match the exact wording required by the tests.
 */

/** @typedef {'U'|'D'|'L'|'R'} Dir */
/** @typedef {(row:number, col:number)=>string} CharAt */

/** Single source of truth for error messages (match tests exactly). */
export const ERRORS = {
    START_NOT_FOUND: 'Start character @ not found',
    MULTIPLE_STARTS: 'Multiple start characters @ found',
    MISSING_END: 'Missing end character',
    MULTIPLE_STARTING_PATHS: 'Multiple starting paths',
    NO_LETTERS: 'No letters collected',

    // Bases used with coordinates/details:
    BROKEN_PATH: 'Broken path',
    NO_VALID_TURN: 'No valid turn',
    FAKE_TURN: 'Fake turn',
    FORK: 'Fork',
    INVALID_CHARACTER: 'Invalid character'
}

// ----------------------------------------------------
// Error helpers
// ----------------------------------------------------
const pos = (row, col) => `(${row},${col})`
const failAt = (base, row, col) => {
    throw new Error(`${base} at ${pos(row, col)}`)
}
const failDetailsAt = (base, details, row, col) => {
    throw new Error(`${base}: ${details} at ${pos(row, col)}`)
}

// -----------------------------
// Small helpers
// -----------------------------
const isLetter = (ch) => /^[A-Z]$/.test(ch)
const isAllowed = (ch) =>
    ch === ' ' || ch === '@' || ch === 'x' || ch === '+' || ch === '|' || ch === '-' || isLetter(ch)

const isHoriz = (dir) => dir === 'L' || dir === 'R'
const isVert = (dir) => dir === 'U' || dir === 'D'

/**
 * Return the two directions you could TURN to from current heading.
 * @param {Dir} dir
 * @returns {[Dir, Dir]}
 */
const turnDirectionsOf = (dir) => (isHoriz(dir) ? ['U', 'D'] : ['L', 'R'])

/** Direction → row/column offset (matrix indexing) */
const OFFSETS = {
    U: { dRow: -1, dCol: 0 },
    D: { dRow: 1, dCol: 0 },
    L: { dRow: 0, dCol: -1 },
    R: { dRow: 0, dCol: 1 }
}

/**
 * Compute next coordinates one step in `dir`.
 * @param {number} row
 * @param {number} col
 * @param {Dir} dir
 * @returns {{row:number,col:number}}
 */
const nextCell = (row, col, dir) => ({ row: row + OFFSETS[dir].dRow, col: col + OFFSETS[dir].dCol })

/**
 * Bounds-safe cell reader for a jagged matrix (rows may have different lengths).
 *
 * Why:
 *  - Per the assignment, input examples are jagged: each row can have a different width.
 *  - This accessor hides all out-of-bounds checks behind a simple function interface.
 *
 * Behavior:
 *  - If (row,col) is outside the number of rows, return a space `' '`.
 *  - If `col` is beyond the end of that particular row (shorter line), return `' '`.
 *  - Otherwise, return the actual character at (row,col).
 *
 * @param {string[]} lines - map rows
 * @returns {CharAt} - safe accessor: (row:number, col:number) => string (single character or space)
 */
const createCellReader = (lines) => {
    const rowCount = lines.length
    return (row, col) => {
        if (row < 0 || row >= rowCount) return ' '
        const line = lines[row] ?? ''
        if (col < 0 || col >= line.length) return ' '
        return line[col]
    }
}

/**
 * Local compatibility (local character orientation): can we enter 'ch' from 'dir'?
 * @param {string} ch
 * @param {Dir} dir
 * @returns {boolean}
 */
const charSupportsDirection = (ch, dir) => {
    if (ch === ' ') return false
    if (isLetter(ch) || ch === '@' || ch === 'x' || ch === '+') return true
    if (ch === '-') return isHoriz(dir)
    if (ch === '|') return isVert(dir)
    return false
}

// -----------------------------
// Over/Under crossings & checks
// -----------------------------

/**
 * Allow going STRAIGHT through a real crossing (not wrong path direction).
 * @param {CharAt} charAt - map accessor
 * @param {number} nextRow - row of the cell directly in front
 * @param {number} nextCol - column of the cell directly in front
 * @param {Dir} dir - direction of travel
 * @returns {boolean}
 */
const canGoStraightThroughCross = (charAt, nextRow, nextCol, dir) => {
    const chNext = charAt(nextRow, nextCol)

    if (isHoriz(dir) && chNext === '|') {
        const upChar = charAt(nextRow - 1, nextCol)
        const downChar = charAt(nextRow + 1, nextCol)
        const after = nextCell(nextRow, nextCol, dir)
        const afterCh = charAt(after.row, after.col)
        const verticalOK =
            charSupportsDirection(upChar, 'D') && charSupportsDirection(downChar, 'U')
        return verticalOK && charSupportsDirection(afterCh, dir)
    }

    if (isVert(dir) && chNext === '-') {
        const leftCh = charAt(nextRow, nextCol - 1)
        const rightCh = charAt(nextRow, nextCol + 1)
        const after = nextCell(nextRow, nextCol, dir)
        const afterCh = charAt(after.row, after.col)
        const horizontalOK =
            charSupportsDirection(leftCh, 'R') && charSupportsDirection(rightCh, 'L')
        return horizontalOK && charSupportsDirection(afterCh, dir)
    }

    return false
}

/**
 * Can we move FORWARD one cell in `dir`? (may use over/under)
 * @param {CharAt} charAt
 * @param {number} row
 * @param {number} col
 * @param {Dir} dir
 * @returns {boolean}
 */
const canMoveForward = (charAt, row, col, dir) => {
    const next = nextCell(row, col, dir)
    const nextCh = charAt(next.row, next.col)
    if (charSupportsDirection(nextCh, dir)) return true
    return canGoStraightThroughCross(charAt, next.row, next.col, dir)
}

/**
 * Is a TURN into `turnDir` locally valid? (no over/under allowed)
 * @param {CharAt} charAt
 * @param {number} row
 * @param {number} col
 * @param {Dir} turnDir
 * @returns {boolean}
 */
const canTurnInto = (charAt, row, col, turnDir) => {
    const next = nextCell(row, col, turnDir)
    const nextCh = charAt(next.row, next.col)
    return charSupportsDirection(nextCh, turnDir)
}

/**
 * Look straight ahead for a '+' in `dir` (up to `scanLimit`, allowing over/under).
 * Used by the LETTER decision policy to justify staying straight and avoid false forks.
 * @param {CharAt} charAt
 * @param {number} row
 * @param {number} col
 * @param {Dir} dir
 * @param {number} scanLimit
 * @returns {boolean}
 */
const hasPlusAhead = (charAt, row, col, dir, scanLimit) => {
    let curRow = row,
        curCol = col
    for (let i = 0; i < scanLimit; i++) {
        const next = nextCell(curRow, curCol, dir)
        curRow = next.row
        curCol = next.col
        const ch = charAt(curRow, curCol)
        if (ch === ' ') return false
        if (ch === '+') return true
        if (ch === 'x') return false
        if (!charSupportsDirection(ch, dir)) {
            if (!canGoStraightThroughCross(charAt, curRow, curCol, dir)) return false
        }
    }
    return false
}

// -----------------------------
// Input validation & start init
// -----------------------------

/**
 * Fail on any disallowed character anywhere.
 * @param {string[]} lines
 * @throws {Error} If an invalid character is found. Message shape:
 *   "Invalid character: '<ch>' at (row,col)".
 */
const validateInputChars = (lines) => {
    for (let row = 0; row < lines.length; row++) {
        const line = lines[row] ?? ''
        for (let col = 0; col < line.length; col++) {
            const ch = line[col]
            if (!isAllowed(ch)) failDetailsAt(ERRORS.INVALID_CHARACTER, `'${ch}'`, row, col)
        }
    }
}

/**
 * Ensure exactly one '@' exists and at least one 'x' exists.
 * @param {string[]} lines
 * @returns {{row:number,col:number}}
 * @throws {Error} If 0 or >1 start markers exist, or if no end marker exists.
 */
const ensureSingleStartAndSomeEnd = (lines) => {
    let start = null,
        startCount = 0,
        endFound = false
    for (let row = 0; row < lines.length; row++) {
        const line = lines[row] ?? ''
        for (let col = 0; col < line.length; col++) {
            const ch = line[col]
            if (ch === '@') {
                start = { row, col }
                startCount++
            }
            if (ch === 'x') endFound = true
        }
    }
    if (startCount === 0) throw new Error(ERRORS.START_NOT_FOUND)
    if (startCount > 1) throw new Error(ERRORS.MULTIPLE_STARTS)
    if (!endFound) throw new Error(ERRORS.MISSING_END)
    return start
}

/**
 * From '@' there must be exactly one valid neighbor to step into.
 * @param {CharAt} charAt
 * @param {{row:number,col:number}} start
 * @returns {Dir}
 * @throws {Error} If zero or multiple valid neighbors exist around '@'.
 */
const initialDirection = (charAt, start) => {
    const neighbors = ['U', 'D', 'L', 'R'].map((dir) => ({
        dir,
        ...nextCell(start.row, start.col, dir)
    }))
    const options = neighbors.filter((n) => charSupportsDirection(charAt(n.row, n.col), n.dir))
    if (options.length === 0) throw new Error(`${ERRORS.BROKEN_PATH} at start`)
    if (options.length > 1) throw new Error(ERRORS.MULTIPLE_STARTING_PATHS)
    return options[0].dir
}

// --------------------------------------------
// Gather options at a decision point
// --------------------------------------------

/**
 * Collect movement options from the current cell.
 * @param {CharAt} charAt
 * @param {number} row
 * @param {number} col
 * @param {Dir} dir
 * @returns {{
 *   canGoForward:boolean,
 *   turnDirA:Dir, turnDirB:Dir,
 *   canTurnA:boolean, canTurnB:boolean,
 *   turnChoiceCount:number
 * }}
 */
const gatherOptions = (charAt, row, col, dir) => {
    const [turnDirA, turnDirB] = turnDirectionsOf(dir)
    const canGoForward = canMoveForward(charAt, row, col, dir)
    const canTurnA = canTurnInto(charAt, row, col, turnDirA)
    const canTurnB = canTurnInto(charAt, row, col, turnDirB)
    return {
        canGoForward,
        turnDirA,
        turnDirB,
        canTurnA,
        canTurnB,
        turnChoiceCount: (canTurnA ? 1 : 0) + (canTurnB ? 1 : 0)
    }
}

// ----------------------------------------------------
// Decision strategies: '+' and letter cells
// ----------------------------------------------------

/**
 * Decide next direction on a '+' cell.
 * @param {CharAt} charAt
 * @param {number} row
 * @param {number} col
 * @param {{canGoForward:boolean,turnDirA:Dir,turnDirB:Dir,canTurnA:boolean,canTurnB:boolean}} opts
 * @returns {Dir}
 * @throws {Error} On fork/no-valid-turn/fake-turn
 */
const decideAtPlus = (
    charAt,
    row,
    col,
    { canGoForward, turnDirA, turnDirB, canTurnA, canTurnB }
) => {
    const optionCount = (canGoForward ? 1 : 0) + (canTurnA ? 1 : 0) + (canTurnB ? 1 : 0)
    if (optionCount > 1) failAt(ERRORS.FORK, row, col)
    if (canTurnA || canTurnB) return canTurnA ? turnDirA : turnDirB

    const cellA = nextCell(row, col, turnDirA)
    const cellB = nextCell(row, col, turnDirB)
    const hasTurnTrace =
        charAt(cellA.row, cellA.col) !== ' ' || charAt(cellB.row, cellB.col) !== ' '
    if (hasTurnTrace) failAt(ERRORS.NO_VALID_TURN, row, col)
    failAt(ERRORS.FAKE_TURN, row, col)
}

/**
 * Decide next direction on a LETTER/@ cell.
 * @param {number} row
 * @param {number} col
 * @param {Dir} dir
 * @param {{canGoForward:boolean,turnDirA:Dir,turnDirB:Dir,canTurnA:boolean,canTurnB:boolean}} opts
 * @param {() => boolean} hasPlusAheadFn
 * @returns {Dir}
 * @throws {Error} On fork/no-valid-turn
 */
const decideAtLetter = (
    row,
    col,
    dir,
    { canGoForward, turnDirA, turnDirB, canTurnA, canTurnB },
    hasPlusAheadFn
) => {
    if (canGoForward) {
        if (canTurnA && canTurnB && !hasPlusAheadFn()) failAt(ERRORS.FORK, row, col)
        return dir
    }
    const count = (canTurnA ? 1 : 0) + (canTurnB ? 1 : 0)
    if (count === 1) return canTurnA ? turnDirA : turnDirB
    if (count === 0) failAt(ERRORS.NO_VALID_TURN, row, col)
    failAt(ERRORS.FORK, row, col)
}

// --------------
// Public API
// --------------

/**
 * Solve the map: return collected letters and exact path.
 * @param {string[]} lines
 * @returns {{letters:string, path:string}}
 * @throws {Error} Errors as defined by ERRORS (messages must match tests)
 */
export function solvePath(lines) {
    if (!Array.isArray(lines)) throw new Error('Input must be an array of strings')

    validateInputChars(lines)

    const charAt = createCellReader(lines)
    const rowCount = lines.length
    const maxWidth = lines.reduce((m, s) => Math.max(m, s ? s.length : 0), 0)

    const start = ensureSingleStartAndSomeEnd(lines)

    let dir = initialDirection(charAt, start)
    let { row, col } = nextCell(start.row, start.col, dir)

    let path = '@'
    let letters = ''
    const seenLetterAt = new Set()
    const stepLimit = Math.max(16, maxWidth * Math.max(1, rowCount) * 8)

    for (let steps = 0; steps <= stepLimit; steps++) {
        const ch = charAt(row, col)
        if (!isAllowed(ch) || ch === ' ') failAt(ERRORS.BROKEN_PATH, row, col)

        path += ch
        if (isLetter(ch)) {
            const key = `${row},${col}`
            if (!seenLetterAt.has(key)) {
                seenLetterAt.add(key)
                letters += ch
            }
        }

        if (ch === 'x') {
            if (letters.length === 0) throw new Error(ERRORS.NO_LETTERS)
            return { letters, path }
        }

        if (ch === '+') {
            const opts = gatherOptions(charAt, row, col, dir)
            dir = decideAtPlus(charAt, row, col, opts)
            ;({ row, col } = nextCell(row, col, dir))
            continue
        }

        if (isLetter(ch) || ch === '@') {
            const opts = gatherOptions(charAt, row, col, dir)
            const plusAheadFn = () => hasPlusAhead(charAt, row, col, dir, maxWidth + rowCount + 4)
            dir = decideAtLetter(row, col, dir, opts, plusAheadFn)
            ;({ row, col } = nextCell(row, col, dir))
            continue
        }

        if (canMoveForward(charAt, row, col, dir)) {
            ;({ row, col } = nextCell(row, col, dir))
            continue
        }

        failAt(ERRORS.BROKEN_PATH, row, col)
    }

    throw new Error(`${ERRORS.BROKEN_PATH}: step limit exceeded`)
}

// Expose pure helpers for unit tests:
export const __internals = {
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
}
