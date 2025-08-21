# PathWalker

**PathWalker** is a React app for solving ASCII "path-finder" maps.
The app finds the unique path from start (`@`) to end (`x`), collects letters along the way, and reports errors for invalid or ambiguous maps.

---

## Assigment

Follow a path of characters & collect letters:

- Start at the character `@`
- Follow the path
- Collect letters
- Stop when you reach the character `x`

Write a piece of code that takes a map of characters as an input and outputs the collected letters and the list of characters of the travelled path.

Input is a map (2-dimensional array) of characters in a data format of your choice (can even be hard-coded as a global constant).

Output:

- Collected letters
- Path as characters

More: https://github.com/softwaresauna/code-challenge

---

## Techstack

- React 19 + Vite
- JavaScript
- ESLint + Prettier
- CSS 
- Monospace font
- Jest

---

## Features

- Input ASCII map via textarea
- Automatically detects unique start and end
- Shows collected letters and the full walked path
- Clear error messages (fork, fake turn, broken path, multiple start/end, etc.)
- Monospace font, mobile-friendly design
- Modular logic, easy to test and extend

---

## Usage

1. **Run the app**

    * Install dependencies:
      `npm install`
    * Start locally:
      `npm run dev`

2. **Enter an ASCII map** in the textarea, e.g. is already found as placeholder:

   ```
     @---A---+  
             |  
     x-B-+   C  
         |   |  
         +---+  
   ```

3. **Click “Solve” or press Enter**

The result will show (collected letters and path), or a clear error will be shown if the map is not correct.

---

## Valid map symbols

* `@` – start
* `x` – end
* `-`, `|`, `+` – path (horizontal, vertical, junction)
* Uppercase letters (A-Z except X) - collected as “letters”
* All other characters will cause an error if the walker steps on them

---

## **Recognized errors**

* Missing start character
* Missing end character
* Fork in path (multiple possible ways)
* Broken path (multiple ways)
* Multiple starts
* Fake turn
* Invalid character
* Infinite loop (but due to other fallbacks not at all likely to appear)

---

## **Coding style**

* Clear separation of logic and UI
* Small, well-named, testable functions
* No code duplication
* Every map step is bounds-safe
* JSDoc used

---

## **Running ESLint**

Format and lint code:

`npm run lint:fix`

This will:
- Check for syntax/style issues
- Automatically format files

---

## **Running tests**

Run tests:

`npm test`

The project includes unit tests to verify the correctness of the pathfinding logic.

Tests cover:

- Input validation (valid and invalid characters)
- Start and end detection rule
- Path traversal, including turns, forks, and fake turns
- Letter collection order and uniqueness
- Error handling for broken paths
- Small functions tests (unit)

Example for one test:

`npm test -- -t "Go straight through intersections"`

---

## **Why Monospace Font?**

The ASCII map is read as a grid of characters, where each character represents exactly one column and row.

Using a monospace font ensures:

- 1:1 alignment between text columns on screen and character indices in the algorithm.
- Consistent spacing for all symbols (-, |, +, @, x, letters).
- Reliable rendering of ASCII "wires" and junctions without visual misalignment.
- Without monospace, proportional fonts would shift characters and break the map's structure.

---

## **Author**

Vedrana Vekić, Frontend developer, 2025

Tested on Node 20.x