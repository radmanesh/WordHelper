# WordHelper Usage

WordHelper searches local word lists in either **Letters + pattern** or
**Wordle** mode. The same Find Words button and Enter key trigger a search in
both modes.

## Getting started

1. Start a local HTTP server from the repository root.
2. Open `http://localhost:8080`.
3. Wait for the dictionary loading status to finish.
4. Select a search tab.
5. Enter the constraints and select **Find Words**.

```bash
python3 -m http.server 8080
```

Opening the HTML file with a `file://` URL may prevent browser dictionary
loading because the app uses `fetch`.

## Letters + pattern mode

Enter letters in the **Enter your letters** field, then optionally enter a
regular expression in **Pattern**.

### Available letters

- Letters are matched case-insensitively.
- Each fixed letter is available as many times as it appears in the input.
- `*` represents an unknown letter or wildcard.
- A maximum of three `*` characters is accepted.

For example, `c*t` means the word must use a `c` and a `t`, with one wildcard
letter in the middle:

- `cat` matches.
- `coat` does not match because it needs two wildcard or fixed letters between
  `c` and `t` after accounting for the fixed letters.

The letters input is a set of available letters, not a required letter order.
The optional pattern controls ordering and exact structure.

### Pattern matching

The pattern uses JavaScript regular expression syntax and is tested against
each word.

Useful patterns include:

| Pattern | Meaning |
| --- | --- |
| `^cat$` | Exactly `cat` |
| `^c` | Starts with `c` |
| `t$` | Ends with `t` |
| `^.{5}$` | Exactly five letters |
| `^c.t$` | Three letters starting with `c` and ending with `t` |

An invalid regular expression is rejected with an alert.

## Wordle mode

Use the **Wordle** tab when you have feedback from guesses.

### Length

Choose a word length from 2 through 15. Changing the length rebuilds the Known
spot and Not here position boxes. Values in positions that still exist are
preserved.

### Known spot

Enter one letter in each Known spot box where that letter is confirmed by a
green tile. An empty box allows any letter in that position.

Typing a letter advances to the next box. Backspace on an empty box moves back
to the previous box.

### Not here

Each Not here box represents letters confirmed by yellow tiles for that
position. Enter letters that must occur elsewhere in the word but must not
appear in the selected position.

Repeated letters across separate Not here boxes each indicate at least one
occurrence; the matcher does not infer an exact repeated-letter count from
those boxes.

### Must include

Enter letters known to occur anywhere in the word. Repeated letters set a
minimum copy count:

- `e` requires at least one `e`.
- `ee` requires at least two `e` characters.

The count also considers letters in Known spot boxes and Not here boxes.

### Exclude

Enter letters ruled out by gray tiles.

- If an excluded letter has no known or required occurrence, all words
  containing it are removed.
- If the same letter is also required, its maximum count is set to the
  minimum count. This models gray feedback for an additional copy after green
  or yellow feedback.

## Results

Both modes render the same results list and states:

- Matching words appear in a grid.
- Words in `enable1.txt` receive a green highlight.
- `No words found` appears when no word satisfies the constraints.
- Dictionary and search errors are reported in the results area or loading
  status.

## Dictionaries

The app loads:

- `dic/words.txt`
- `dic/enable1.txt`

At startup, it merges both lists and removes duplicate lowercase entries.
Enable1 matches are highlighted in green. Wordle matching only includes
lowercase `a`-through-`z` words; words containing punctuation or apostrophes
are skipped.

## Testing

The Wordle constraint matcher has Node.js tests and can run without browser
dependencies:

```bash
node --test tests/wordleMatch.test.js
```
