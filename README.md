# WordHelper

WordHelper is a browser-based word search tool. It combines a rack-style
letter search with a Wordle-style constraint search, using local dictionary
files so there is no backend or API dependency.

## Search modes

### Letters + pattern

Find dictionary words that can be formed from the available letters.

- Enter fixed letters and use `*` for up to three wildcards.
- Optionally provide a JavaScript regular expression in **Pattern**.
- A word can use each fixed letter only as many times as it appears in the
  letter input.

Examples:

| Letters | Pattern | Matches similar to |
| --- | --- | --- |
| `cat` |  | `cat`, `act` |
| `c*t` | `^c.t$` | Three-letter words beginning with `c` and ending in `t` |
| `sp**` | `^sp` | Words beginning with `sp` that can use two wildcards |

### Wordle

Filter words by a target word length and Wordle feedback:

- **Length:** Word length from 2 to 15; defaults to 5.
- **Known spot:** Green/known letters in their exact positions.
- **Not here:** Yellow letters that must occur somewhere except in that position.
- **Must include:** Letters that must occur in the word. Repeat a letter to
  require multiple copies, for example `ee`.
- **Exclude:** Gray letters that are not allowed to occur, unless the same
  letter is required and the exclusion represents an additional copy.

Example: for a five-letter answer with `c` at position 1, `a` and `r` absent
from positions 2 and 3, an `e`, and no `t`, enter:

- Length: `5`
- Known spot: `c`, with the remaining boxes empty
- Not here: enter `a` and `r` in the appropriate position boxes
- Must include: `e`
- Exclude: `t`

For the full rule and input behavior details, see [Usage](docs/usage.md).

## Run locally

The app loads dictionaries with `fetch`, so serve the project through HTTP
rather than opening `index.html` directly.

```bash
cd WordHelper
python3 -m http.server 8080
```

Open `http://localhost:8080` in a browser.

## Dictionaries

The app loads `dic/words.txt` and `dic/enable1.txt`. Words from `enable1.txt`
are added to the search if they are not already in `words.txt`.

Matching results found in `enable1.txt` are highlighted green in the results
list.

## Tests

Run the Node test suite for the Wordle matcher:

```bash
node --test tests/wordleMatch.test.js
```

No package installation or build step is required.
