/**
 * Wordle-mode matching. Pure functions: loaded as a plain <script> in the
 * browser (globals) and via require() in Node for tests.
 *
 * Input shape used throughout:
 *   { length: number,
 *     known: string[],    // one entry per position, '' = any letter
 *     notHere: string[],  // one entry per position, letters that are in the word but not here
 *     mustInclude: string,// letters somewhere in the word; repeats mean "at least that many"
 *     exclude: string }   // ruled-out letters
 */

/**
 * @description Lowercases and keeps only the letters a-z
 * @param {string} raw - Any user-typed text
 * @returns {string} Letters only, lowercase
 */
function normalizeLetters(raw) {
    return String(raw || '').toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * @description Last letter typed into a single-letter box
 * @param {string} raw - The box's current value
 * @returns {string} The last a-z letter, lowercase, or ''
 */
function lastLetter(raw) {
    const letters = normalizeLetters(raw);
    return letters.slice(-1);
}

/**
 * @description The letter a single-letter box should hold after an input event.
 * Prefers the letter just typed (so it replaces the old one wherever the caret was),
 * falling back to the last letter in the box (paste, or a non-letter typed).
 * @param {string} value - The box's value after the input
 * @param {string|null} inserted - The input event's data (what was typed), if any
 * @returns {string} One lowercase letter, or ''
 */
function boxLetter(value, inserted) {
    return lastLetter(inserted) || lastLetter(String(value || '').replace(inserted || '', ''));
}

/**
 * @description Counts each letter in a string
 * @param {string} letters - Normalized letters
 * @returns {Record<string, number>} Count per letter
 */
function countLetters(letters) {
    const counts = {};
    for (const letter of letters) {
        counts[letter] = (counts[letter] || 0) + 1;
    }
    return counts;
}

/**
 * @description Turns Wordle inputs into position rules and per-letter count limits.
 * min(L) = largest of: copies in mustInclude, copies in known, 1 if L is in any notHere box.
 * An excluded letter gets max(L) = min(L), so "excluded but present" means "no extra copies".
 * @param {object} input - See the input shape at the top of this file
 * @returns {{length: number, known: string[], notHere: string[][], min: Record<string, number>, max: Record<string, number>}}
 */
function buildWordleConstraints(input) {
    const length = input.length;
    const known = [];
    const notHere = [];
    for (let i = 0; i < length; i++) {
        known.push(lastLetter((input.known || [])[i]));
        notHere.push(normalizeLetters((input.notHere || [])[i]).split(''));
    }

    const min = {};
    const raise = (letter, n) => {
        if (n > (min[letter] || 0)) min[letter] = n;
    };
    const mustCounts = countLetters(normalizeLetters(input.mustInclude));
    const knownCounts = countLetters(known.join(''));
    Object.entries(mustCounts).forEach(([letter, n]) => raise(letter, n));
    Object.entries(knownCounts).forEach(([letter, n]) => raise(letter, n));
    notHere.flat().forEach(letter => raise(letter, 1));

    const max = {};
    for (const letter of new Set(normalizeLetters(input.exclude))) {
        max[letter] = min[letter] || 0;
    }

    return { length, known, notHere, min, max };
}

/**
 * @description Checks one dictionary word against the constraints
 * @param {string} word - Dictionary word (any case)
 * @param {object} constraints - From buildWordleConstraints
 * @returns {boolean} True if the word fits
 */
function matchesWordle(word, constraints) {
    const w = String(word).toLowerCase();
    if (w.length !== constraints.length || !/^[a-z]+$/.test(w)) return false;

    for (let i = 0; i < w.length; i++) {
        if (constraints.known[i] && constraints.known[i] !== w[i]) return false;
        if (constraints.notHere[i].includes(w[i])) return false;
    }

    const counts = countLetters(w);
    for (const [letter, n] of Object.entries(constraints.min)) {
        if ((counts[letter] || 0) < n) return false;
    }
    for (const [letter, n] of Object.entries(constraints.max)) {
        if ((counts[letter] || 0) > n) return false;
    }
    return true;
}

/**
 * @description Filters the dictionary with Wordle inputs, keeping order and original casing
 * @param {string[]} dictionary - All words
 * @param {object} input - See the input shape at the top of this file
 * @returns {string[]} Matching words
 */
function findWordleWords(dictionary, input) {
    const constraints = buildWordleConstraints(input);
    return dictionary.filter(word => matchesWordle(word, constraints));
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { normalizeLetters, lastLetter, boxLetter, buildWordleConstraints, matchesWordle, findWordleWords };
}
