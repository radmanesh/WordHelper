# Wordle mode — design (short)

Date: 2026-12-27 · Status: awaiting approval

## Intent and why
When stuck on Wordle, the user knows some letters of the answer — some with a known
position, some only "somewhere in the word" (sometimes also "but not in slot N"),
and some ruled out. The current search is rack-based (letters + `*` wildcards +
optional regex), which can't express "must include" without writing lookahead regex.
Add a second input mode for this, while leaving the current mode untouched.

## Goals
- Two search modes, switched by tabs: **Letters + pattern** (current, unchanged) and **Wordle**.
- Wordle mode inputs:
  - **Length** selector, default 5 (range 2–15); changes the number of boxes.
  - **Known spot** row: one box per position; a letter there must be in that exact spot; empty = any letter.
  - **Not here** row: one box per position, may hold several letters; each letter must be
    in the word but not in that spot.
  - **Must include** text box: letters that appear somewhere; repeating a letter (`ee`)
    means at least that many copies.
  - **Exclude** text box: letters ruled out (Wordle's gray tiles).
- Results are rendered exactly as today: same list, same green `enable` highlight, same
  "No words found" / error states.
- Works well on a phone: boxes large enough to tap; typing a letter advances to the next box;
  Backspace on an empty box moves back.

## Non-goals
- No change to the current mode's behaviour, validation (3-wildcard cap) or regex box.
- No board/rack combination ("board letters don't use up tiles") — user unsure; out of scope.
- No sorting/ranking changes to results.

## Anti-goals
- Output that differs between modes for the same matching words.
- Wordle mode that silently ignores the Wordle double-letter case (see rules).

## Matching rules (Wordle mode)
All comparisons lowercase. For each letter L:
- `min(L)` = the largest of: copies of L in **Must include**; copies of L in **Known spot**;
  1 if L is in any **Not here** box.
  (Repeated letters across Not here boxes only imply ≥1, since they may come from
  different guesses; the user types `ee` in Must include to require two.)
- If L is in **Exclude**: `max(L)` = `min(L)` (so excluded-but-present means "no extra
  copies", matching Wordle's gray-after-green behaviour); if `min(L)` is 0, L is banned.
- A word matches when: length equals the selected length; every Known spot letter is in
  place; no Not here letter sits in its slot; each letter's count is within [min, max].

## Approaches considered
1. **Same page, tabs, new filter function sharing dictionary + renderer** — chosen.
   Adds ~100 lines; current code path untouched; output identical by construction.
2. Translate Wordle inputs into `*****` + regex for the existing search — rejected:
   collides with the 3-wildcard cap and rack logic, needs special cases in code meant to stay as-is.
3. Separate Wordle page — rejected: reloads both dictionaries and duplicates rendering,
   which would drift from the current output.

## Decided how
- Vanilla JS/HTML/CSS in the existing files (`index.html`, `wordHelper.js`, `styles.css`).
- Extract the current result-rendering into a shared function used by both modes.
- The Wordle matcher is a pure function (inputs → predicate) so it can be tested without the DOM.

## Builder's calls (marked as mine, open to correction)
- Wordle mode only returns words made purely of letters a–z (dictionary entries with
  apostrophes etc. are skipped there).
- Inputs ignore non-letters; a Known spot box holds at most one letter.
- Find Words button + Enter key trigger the search, as in the current mode.
- Tests: the repo's browser test file is fully commented out and there is no package.json,
  so the pure matcher gets a small Node test script under `tests/`.
