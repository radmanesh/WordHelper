# Wordle Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a second, Wordle-style search mode (known spots, not-here letters, must-include, exclude) beside the unchanged letters+pattern mode, with identical result rendering.

**Architecture:** A new pure module `wordleMatch.js` turns Wordle inputs into per-letter min/max counts plus position rules and filters the dictionary; it works in the browser (global functions) and in Node (`module.exports`) so it is unit-tested with `node --test`. `wordHelper.js` gains tabs, the Wordle panel's box behaviour, and a shared `renderResults` used by both modes.

**Tech Stack:** Vanilla HTML/CSS/JS (no build, no package.json); Node ≥18 built-in `node:test` + `node:assert/strict` for tests (local Node is v26).

**Spec:** `docs/superpowers/specs/2026-12-27-wordle-mode-design.md`

## Global Constraints

- Current mode ("Letters + pattern") behaviour, validation (max 3 `*`), and regex handling must not change.
- Results in both modes render through the same function: `.word` divs, `.word.enable` for enable1 words, `.no-results` "No words found", `.error` on failure.
- Length selector range 2–15, default 5.
- All matching is lowercase; Wordle mode returns only words matching `/^[a-z]+$/` after lowercasing.
- `min(L)` = max(copies in Must include, copies in Known spot, 1 if L in any Not here box). If L excluded: `max(L) = min(L)` (banned when min is 0).
- Must work on phones: tappable boxes, typing advances to next Known box, Backspace on empty Known box moves focus back.
- Commits in this repo are GPG-signed; signing fails inside the sandbox. Commit outside the sandbox (via the permission prompt) or leave commits to the user — ask once, then apply that choice to every commit step.

## Review Focus

1. **Uppercase / mixed-case input and dictionary entries** (`Apple`, typed `A`) — expected to match case-insensitively. Test in Task 1.
2. **Excluded letter that is also green/yellow** (SPEED: E green, second E gray) — expected "exactly as many as required", not "banned". Test in Task 1.
3. **Junk typed into boxes on a phone** (pasted `"Ab1"`, autocapitalised letters, spaces) — expected: Known box keeps the last letter only, other fields keep only a–z. Test in Task 1 (`normalizeLetters`, `lastLetter`).
4. **Changing length after filling boxes** — expected: boxes rebuilt to new length, existing values kept for positions that still exist. Verified in Task 3 manual check.
5. **Existing `input[type="text"]` CSS (`width:200px; min-width:200px`) inflating letter boxes** — expected: boxes stay square (~2.75em) on a 375px-wide screen, all 5 in one row. Verified in Task 3 manual check.

---

### Task 1: Pure Wordle matcher

**Files:**
- Create: `wordleMatch.js`
- Test: `tests/wordleMatch.test.js`

**Interfaces:**
- Produces (globals in browser, `module.exports` in Node):
  - `normalizeLetters(raw: string) -> string` — lowercase, keep only a–z.
  - `lastLetter(raw: string) -> string` — last char of `normalizeLetters(raw)` or `''`.
  - `buildWordleConstraints(input) -> constraints` where
    `input = { length: number, known: string[] /* length entries, '' = empty */, notHere: string[] /* length entries, each may hold several letters */, mustInclude: string, exclude: string }`
    and `constraints = { length: number, known: string[], notHere: string[][], min: Record<string, number>, max: Record<string, number> }` (`max` only has entries for excluded letters).
  - `matchesWordle(word: string, constraints) -> boolean`
  - `findWordleWords(dictionary: string[], input) -> string[]` — preserves dictionary order and original casing of returned words.
- Export footer: `if (typeof module !== 'undefined' && module.exports) { module.exports = { normalizeLetters, lastLetter, buildWordleConstraints, matchesWordle, findWordleWords }; }`

- [ ] **Step 1: Write the failing tests** in `tests/wordleMatch.test.js` (`const { ... } = require('../wordleMatch.js')`). Helper: `const q = (o) => ({ length: 5, known: ['', '', '', '', ''], notHere: ['', '', '', '', ''], mustInclude: '', exclude: '', ...o });` and `const dict = ['crane', 'Apple', 'speed', 'spend', 'erase', 'abbey', "o'clock", 'cran', 'cranes', 'eerie', 'sheep'];`

```js
test('length only', () => assert.deepEqual(findWordleWords(dict, q({})), ['crane', 'Apple', 'speed', 'spend', 'erase', 'abbey', 'eerie', 'sheep']));
test('non a-z words skipped', () => assert.deepEqual(findWordleWords(["o'cl", 'oclk'], q({ length: 4 })), ['oclk']));
test('known spot, case-insensitive', () => assert.deepEqual(findWordleWords(dict, q({ known: ['A', '', '', '', ''] })), ['Apple', 'abbey']));
test('not here requires letter elsewhere', () => assert.deepEqual(findWordleWords(dict, q({ notHere: ['', '', '', '', 'e'] })), ['speed', 'spend', 'abbey', 'sheep']));
test('must include counts copies', () => assert.deepEqual(findWordleWords(dict, q({ mustInclude: 'ee' })), ['speed', 'erase', 'eerie', 'sheep']));
test('exclude bans absent letters', () => assert.deepEqual(findWordleWords(dict, q({ exclude: 'e' })), []));
test('exclude after green caps count (SPEED case)', () => assert.deepEqual(findWordleWords(dict, q({ known: ['s', '', 'e', '', ''], exclude: 'e' })), ['spend']));
test('min/max built per spec', () => { const c = buildWordleConstraints(q({ known: ['e', '', '', '', ''], notHere: ['', 'r', 'r', '', ''], mustInclude: 'eex', exclude: 'xz' })); assert.deepEqual(c.min, { e: 2, r: 1, x: 1 }); assert.deepEqual(c.max, { x: 1, z: 0 }); });
test('normalizeLetters / lastLetter', () => { assert.equal(normalizeLetters(' A b1!c '), 'abc'); assert.equal(lastLetter('Ab1'), 'b'); assert.equal(lastLetter('1 '), ''); });
```

- [ ] **Step 2: Run tests, expect failure**
Run: `node --test tests/wordleMatch.test.js`
Expected: FAIL — `Cannot find module '../wordleMatch.js'`.

- [ ] **Step 3: Implement `wordleMatch.js`** with the interfaces above. `matchesWordle`: lowercase the word; reject if not `/^[a-z]+$/` or wrong length; check each `known[i]` equals `word[i]`; reject if `notHere[i]` includes `word[i]`; count letters and check `count >= min[L]` for every `min` key and `count <= max[L]` for every `max` key. Inputs are run through `normalizeLetters` inside `buildWordleConstraints` (so callers may pass raw strings).

- [ ] **Step 4: Run tests, expect pass**
Run: `node --test tests/wordleMatch.test.js`
Expected: all 9 tests pass, `# fail 0`.

- [ ] **Step 5: Commit**
`git add -- wordleMatch.js tests/wordleMatch.test.js && git commit -m "Add Wordle matcher with tests" -- wordleMatch.js tests/wordleMatch.test.js`

---

### Task 2: Tabs + shared renderer (current mode unchanged)

**Files:**
- Modify: `index.html`, `wordHelper.js`, `styles.css`

**Interfaces:**
- Produces in `wordHelper.js` (inside the `DOMContentLoaded` closure):
  - `renderResults(words: string[]) -> void` — exactly today's rendering block (empty → `.no-results`, else `.word` / `.word enable` divs).
  - `let mode = 'letters'` (`'letters' | 'wordle'`); `setMode(next) -> void` toggles panels' `hidden`, tabs' `aria-selected` and `.active`.
  - `performLettersSearch()` — today's `performSearch`, renamed, calling `renderResults`.
  - `performSearch()` — dispatches to `performLettersSearch` or `performWordleSearch` (Task 3; until then a stub that does nothing) by `mode`. Button click and Enter keys call `performSearch`.
- Produces in `index.html`: tab buttons `#tabLetters`, `#tabWordle` (`role="tab"`) in a `role="tablist"` container above the inputs; panels `#panelLetters` (wraps the two existing `.input-row`s, unchanged ids) and `#panelWordle` (`hidden`, empty for now); the existing `#findWords` button stays after both panels, shared.
- `index.html` loads `wordleMatch.js` before `wordHelper.js` (both `defer`).

- [ ] **Step 1: Implement** the markup, `renderResults` extraction, `setMode`, tab click handlers, and tab styles (`.tabs`, `.tab`, `.tab.active` using `--secondary-color`).
- [ ] **Step 2: Verify current mode unchanged** — serve with `python3 -m http.server 8000` (if binding fails with EPERM, that is the sandbox; ask the user to allow local binding or run it themselves) and open `http://localhost:8000`. Letters `c*t`, no pattern → same list as before the change (compare against `git stash` baseline or the previous commit); pattern `^c.t$` → filtered list; switching to Wordle tab hides letter inputs, back restores them with values intact.
- [ ] **Step 3: Commit** `index.html wordHelper.js styles.css` — "Add mode tabs and shared results renderer".

---

### Task 3: Wordle panel

**Files:**
- Modify: `index.html`, `wordHelper.js`, `styles.css`

**Interfaces:**
- Consumes: `buildWordleConstraints`/`findWordleWords`, `normalizeLetters`, `lastLetter` (Task 1); `renderResults`, `setLoading`, `performSearch` dispatch (Task 2).
- Produces in `#panelWordle`: `<select id="wordLength">` (options 2–15, 5 selected); `#knownBoxes` and `#notHereBoxes` containers (filled by JS); `<input id="mustInclude">`, `<input id="exclude">`; row labels "Known spot", "Not here", "Must include", "Exclude".
- Produces in `wordHelper.js`: `buildBoxes(length: number) -> void` (rebuilds both rows, keeping existing values for indices < new length); `readWordleInput() -> input` (Task 1 shape); `performWordleSearch()` — `setLoading(true, 'Searching words...')`, guard dictionary not loaded (same alert as current mode), `renderResults(findWordleWords(dictionary, readWordleInput()))`, `setLoading(false)`, errors handled like current mode.

- [ ] **Step 1: Implement markup and box building.** Each box: `<input type="text" class="letter-box known|not-here" data-index="i" aria-label="Letter i+1 known|not here" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">`. All Wordle text inputs carry the same autocapitalize/autocorrect attributes.
- [ ] **Step 2: Implement box behaviour** (listen to `input`, not `keypress`, for phone keyboards): Known box value ← `lastLetter(value)`, and if non-empty focus next Known box; Not here box and the two text fields value ← `normalizeLetters(value)`; `keydown` Backspace on an empty Known box focuses the previous one; Enter anywhere in `#panelWordle` calls `performSearch`. `#wordLength` `change` → `buildBoxes(Number(value))`.
- [ ] **Step 3: Styles.** `.letter-box` must override the generic `input[type="text"]` and `.input-row input[type="text"]` widths: `width: 2.75em; min-width: 0; height: 2.75em; padding: 0; margin: 0; text-align: center; text-transform: uppercase; font-size: 20px;` Known boxes get a green-tinted border, Not here boxes amber; `.boxes { display: flex; gap: 6px; }`.
- [ ] **Step 4: Manual verification** (dev server as in Task 2; use the browser at a 375×740 viewport):
  - Length 5, Known `_ _ _ _ E`, Exclude `s` → results all end in `e`, none contain `s`, enable1 words green.
  - Known `S _ E _ _`, Exclude `e` → `spend`-type words only (no `speed`).
  - Must include `ee` → every result has ≥2 E's.
  - Type `A`, `b`, `1` into consecutive boxes → boxes show `A`, `B`, focus stays on box 3 (the `1` is dropped).
  - Fill boxes, change length 5 → 7 → 4: first positions keep their letters, box count follows.
  - At 375px wide, 5 boxes sit on one row and are square; with length 15 the row wraps without horizontal page scroll.
  - Letters + pattern tab still behaves as in Task 2 Step 2.
- [ ] **Step 5: Run unit tests again** — `node --test tests/wordleMatch.test.js`, `# fail 0`.
- [ ] **Step 6: Commit** `index.html wordHelper.js styles.css` — "Add Wordle search mode UI".
