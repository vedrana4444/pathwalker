/**
 * PathWalker.component.jsx
 * ------------------------
 * Presentation/UI-only component that lets the user paste/write an ASCII map,
 * runs the core solver, and displays either the result or a readable error.
 *
 * Design goals:
 * - Keep UI logic thin, all path logic lives in core/pathwalker.js
 * - Nice keyboard UX: Cmd+Enter = solve, Enter = newline
 * - Small, readable code with good naming
 * - Small note for users & example map
 */

import React, { useState } from 'react'
import styles from './PathWalker.module.css'

import Textarea from '../Textarea/Textarea.component.jsx'
import Button from '../Button/Button.component.jsx'
import { solvePath } from '../../core/pathwalker.js'

// A compact default sample that is valid and exercises most rules.
const EXAMPLE_MAP =
    '  @---A---+  \n' + '          |  \n' + '  x-B-+   C  \n' + '      |   |  \n' + '      +---+  '

const PathWalker = () => {
    const [input, setInput] = useState(EXAMPLE_MAP)
    const [result, setResult] = useState({ letters: '', path: '' })
    const [error, setError] = useState('')

    const handleSolve = () => {
        setError('')

        // Empty input is a UI error
        if (!input.trim().length) {
            setError('Input is empty. Please enter a valid map.')
            setResult({ letters: '', path: '' })
            return
        }

        try {
            const lines = input.split(/\r?\n/)
            const out = solvePath(lines)
            setResult(out)
        } catch (e) {
            setError(e?.message ?? String(e))
            setResult({ letters: '', path: '' })
        }
    }

    return (
        <div className={styles.container}>
            <div className="subtitle">Software Sauna</div>
            <h1>Code Challenge</h1>

            <div className={styles.pathwalker}>
                <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                            e.preventDefault()
                            handleSolve()
                        }
                    }}
                />

                <div className={styles.rules}>
                    <h3>
                        <strong>Rules</strong>
                    </h3>
                    <p>
                        Allowed characters: space, - (up/down), | (left/right), + (junction), @
                        (start), x (end), A-Z (uppercase characters).
                        <br />
                        Move only along valid path symbols. Errors: forks, broken paths, multiple
                        starts, etc.
                    </p>
                    <p>Enter = new line. Cmd+Enter or Solve button = run the solver.</p>
                    <p>Output: collected letters and the exact walked path.</p>
                </div>
            </div>

            <Button onClick={handleSolve}>Solve</Button>

            {error && <div className={styles.error}>Error: {error}</div>}

            {!error && result.letters && (
                <div className={styles.output}>
                    <div>
                        <strong>Letters:</strong> {result.letters}
                    </div>
                    <div>
                        <strong>Path:</strong> {result.path}
                    </div>
                </div>
            )}
        </div>
    )
}

export default PathWalker
