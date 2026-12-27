// Unit tests for the Wordle-mode matcher. Run with: node --test tests/wordleMatch.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
    normalizeLetters,
    lastLetter,
    boxLetter,
    buildWordleConstraints,
    findWordleWords,
} = require('../wordleMatch.js');

const q = (o) => ({
    length: 5,
    known: ['', '', '', '', ''],
    notHere: ['', '', '', '', ''],
    mustInclude: '',
    exclude: '',
    ...o,
});

const dict = ['crane', 'Apple', 'speed', 'spend', 'erase', 'abbey', "o'clock", 'cran', 'cranes', 'eerie', 'sheep'];

test('length only', () =>
    assert.deepEqual(findWordleWords(dict, q({})), ['crane', 'Apple', 'speed', 'spend', 'erase', 'abbey', 'eerie', 'sheep']));

test('non a-z words skipped', () =>
    assert.deepEqual(findWordleWords(["o'cl", 'oclk'], q({ length: 4 })), ['oclk']));

test('known spot, case-insensitive', () =>
    assert.deepEqual(findWordleWords(dict, q({ known: ['A', '', '', '', ''] })), ['Apple', 'abbey']));

test('not here requires letter elsewhere', () =>
    assert.deepEqual(findWordleWords(dict, q({ notHere: ['', '', '', '', 'e'] })), ['speed', 'spend', 'abbey', 'sheep']));

test('must include counts copies', () =>
    assert.deepEqual(findWordleWords(dict, q({ mustInclude: 'ee' })), ['speed', 'erase', 'eerie', 'sheep']));

test('exclude bans absent letters', () =>
    assert.deepEqual(findWordleWords(dict, q({ exclude: 'e' })), []));

test('exclude after green caps count (SPEED case)', () =>
    assert.deepEqual(findWordleWords(dict, q({ known: ['s', '', 'e', '', ''], exclude: 'e' })), ['spend']));

test('min/max built per spec', () => {
    const c = buildWordleConstraints(q({
        known: ['e', '', '', '', ''],
        notHere: ['', 'r', 'r', '', ''],
        mustInclude: 'eex',
        exclude: 'xz',
    }));
    assert.deepEqual(c.min, { e: 2, r: 1, x: 1 });
    assert.deepEqual(c.max, { x: 1, z: 0 });
});

test('normalizeLetters / lastLetter', () => {
    assert.equal(normalizeLetters(' A b1!c '), 'abc');
    assert.equal(lastLetter('Ab1'), 'b');
    assert.equal(lastLetter('1 '), '');
});

test('boxLetter prefers the typed letter over the old one, wherever the caret was', () => {
    assert.equal(boxLetter('ba', 'b'), 'b'); // caret before existing 'a'
    assert.equal(boxLetter('ab', 'b'), 'b'); // caret after existing 'a'
    assert.equal(boxLetter('Ab1', null), 'b'); // paste: no inserted data, fall back to last letter
    assert.equal(boxLetter('a1', '1'), 'a'); // non-letter typed: keep the existing letter
});
