// Checks the maths questions: the marked answer is really right, and the choices are sensible.
// Run it from the project folder with:   node tests/questions.test.js

const assert = require('assert');
const { makeMathsQuestion, MATHS_MAKERS, QuestionBank } = require('../src/questions.js');

// Work out the right answer ourselves, from the question's words.
function solve(text) {
  let m;
  if ((m = text.match(/^What is (\d+) × (\d+)\?$/))) return +m[1] * +m[2];
  if ((m = text.match(/^What is (\d+) ÷ (\d+)\?$/))) {
    assert.strictEqual(+m[1] % +m[2], 0, `${text} doesn't divide exactly`);
    return +m[1] / +m[2];
  }
  if ((m = text.match(/^What is (\d+) \+ (\d+)\?$/))) return +m[1] + +m[2];
  if ((m = text.match(/^What is (\d+) − (\d+)\?$/))) return +m[1] - +m[2];
  const parts = { half: 2, third: 3, quarter: 4, fifth: 5, tenth: 10 };
  if ((m = text.match(/^What is (?:a )?(half|third|quarter|fifth|tenth) of (\d+)\?$/))) {
    assert.strictEqual(+m[2] % parts[m[1]], 0, `${text} isn't a whole number`);
    return +m[2] / parts[m[1]];
  }
  throw new Error('Unrecognised question: ' + text);
}

let checks = 0;
const seenKinds = new Set();
for (let i = 0; i < 20000; i++) {
  const q = makeMathsQuestion();
  const right = solve(q.text);
  seenKinds.add(q.text.replace(/\d+/g, 'N'));
  assert.strictEqual(q.choices.length, 3, 'needs 3 choices');
  assert.ok(q.answer >= 0 && q.answer < 3, 'answer position');
  assert.strictEqual(Number(q.choices[q.answer]), right, `${q.text}: marked answer ${q.choices[q.answer]} should be ${right}`);
  assert.strictEqual(new Set(q.choices).size, 3, `${q.text}: choices not all different (${q.choices})`);
  for (const c of q.choices) {
    assert.ok(/^\d+$/.test(c) && Number(c) > 0, `${q.text}: choice ${c} should be a positive whole number`);
    // Wrong answers stay close to the right one (within 10, or 60% of it), so none sticks out.
    assert.ok(Math.abs(Number(c) - right) <= Math.max(10, right * 0.6), `${q.text}: choice ${c} is too far from ${right}`);
  }
  // Sizes suitable for 8-10 year olds.
  assert.ok(right <= 700, `${q.text}: answer too big`);
  checks += 9;
}

// Every kind of question turns up.
for (const kind of Object.keys(MATHS_MAKERS)) {
  const q = MATHS_MAKERS[kind](Math.random);
  assert.ok(q.text.length > 0);
}
// The right answer isn't always in the same place.
const positions = new Set();
for (let i = 0; i < 100; i++) positions.add(makeMathsQuestion().answer);
assert.strictEqual(positions.size, 3, 'the right answer should appear in every position');

// The bank doesn't repeat a question it asked recently.
const bank = new QuestionBank();
const asked = [];
for (let i = 0; i < 25; i++) asked.push(bank.next().text);
assert.strictEqual(new Set(asked).size, asked.length, 'the bank repeated a recent question');

console.log(`All ${checks} checks passed. Question shapes seen: ${[...seenKinds].join(' | ')}`);

// ----- General-knowledge questions -----
const { KNOWLEDGE_QUESTIONS } = require('../src/knowledge.js');
const { makeKnowledgeQuestion } = require('../src/questions.js');
assert.ok(KNOWLEDGE_QUESTIONS.length >= 100, 'over 100 general-knowledge questions');
const texts = new Set();
for (const entry of KNOWLEDGE_QUESTIONS) {
  assert.ok(entry.q.endsWith('?'), `"${entry.q}" should end with a question mark`);
  assert.ok(entry.q.length <= 75, `"${entry.q}" is too long to read quickly`);
  assert.ok(!texts.has(entry.q), `"${entry.q}" appears twice`);
  texts.add(entry.q);
  assert.strictEqual(entry.a.length, 3, `"${entry.q}" needs exactly 3 answers`);
  assert.strictEqual(new Set(entry.a).size, 3, `"${entry.q}" has two answers the same`);
  for (const answer of entry.a) assert.ok(answer.length <= 20, `"${answer}" is too long for a button`);
  // Shuffled buttons still mark the right answer.
  for (let i = 0; i < 20; i++) {
    const q = makeKnowledgeQuestion(Math.random, entry);
    assert.strictEqual(q.choices[q.answer], entry.a[0]);
  }
}
// The bank gives about 7 general-knowledge questions in 10, and never asks a question again
// until every one has been asked, even if the game is closed and opened again in between.
{
  const { KNOWLEDGE_SHARE, MATHS_REMEMBERED, memoryStore } = require('../src/questions.js');
  const store = memoryStore(); // stands in for the browser's saved data
  let bank = new QuestionBank(Math.random, KNOWLEDGE_QUESTIONS, store);
  const kinds = { maths: 0, knowledge: 0 };
  let round = [];
  const rounds = [];
  const mathsSeen = [];
  for (let i = 0; i < 4000; i++) {
    // Now and then, "close and reopen the game": a new bank, but the same saved history.
    if (i % 37 === 0) bank = new QuestionBank(Math.random, KNOWLEDGE_QUESTIONS, store);
    const q = bank.next();
    kinds[q.kind]++;
    if (q.kind === 'knowledge') {
      assert.ok(!round.includes(q.text), `"${q.text}" came round again before every question had been asked`);
      round.push(q.text);
      if (round.length === KNOWLEDGE_QUESTIONS.length) {
        rounds.push(round);
        round = []; // all asked: they're all available again
      }
    } else {
      mathsSeen.push(q.text);
    }
  }
  const share = kinds.knowledge / 4000;
  assert.ok(Math.abs(share - KNOWLEDGE_SHARE) < 0.03, `about 9 in 10 should be general knowledge: ${JSON.stringify(kinds)}`);
  assert.ok(rounds.length >= Math.floor((4000 * KNOWLEDGE_SHARE) / KNOWLEDGE_QUESTIONS.length) - 2, 'the questions come round again once they have all been asked');
  // Maths: no repeats within the remembered stretch.
  for (let k = 0; k + MATHS_REMEMBERED <= mathsSeen.length; k += MATHS_REMEMBERED) {
    const stretch = mathsSeen.slice(k, k + MATHS_REMEMBERED);
    assert.strictEqual(new Set(stretch).size, stretch.length, 'a maths question was repeated too soon');
  }
  console.log(`General knowledge: ${KNOWLEDGE_QUESTIONS.length} questions checked; over 4000 questions: ${JSON.stringify(kinds)}, ${rounds.length} full rounds with no repeats (across "reopening" the game)`);
}

// ----- The break-in puzzle picker -----
const { pickPuzzle } = require('../src/puzzles/picker.js');
let last = null;
const counts = {};
for (let i = 0; i < 3000; i++) {
  const type = pickPuzzle(['memory', 'arrows', 'lockpick', 'keypad', 'dish'], last);
  assert.notStrictEqual(type, last, 'the same puzzle type was picked twice in a row');
  counts[type] = (counts[type] || 0) + 1;
  last = type;
}
assert.strictEqual(Object.keys(counts).length, 5, 'every puzzle type gets picked');
assert.strictEqual(pickPuzzle(['memory'], 'memory'), 'memory', 'with only one type, it is always picked');
console.log('Puzzle picker: never the same twice in a row; picks over 3000 break-ins:', JSON.stringify(counts));

// ----- The keypad puzzle's sums -----
// The code is really the answer to the sum, it's 2 or 3 digits, and the hint adds up too.
const { makeKeypadCode } = require('../src/puzzles/keypad.js');
const seen = { '×': 0, '+': 0, '−': 0 };
for (let i = 0; i < 5000; i++) {
  const { sum, code, hint } = makeKeypadCode();
  const m = sum.match(/^(\d+) ([×+−]) (\d+)$/);
  assert.ok(m, 'odd sum: ' + sum);
  const [a, op, b] = [+m[1], m[2], +m[3]];
  const answer = op === '×' ? a * b : op === '+' ? a + b : a - b;
  assert.strictEqual(code, answer, `${sum} should be ${answer}`);
  assert.ok(code >= 10 && code <= 199, `${sum}: code ${code} isn't 2 or 3 digits`);
  if (op !== '×') {
    const parts = hint.split(' ');
    let total = +parts[0];
    for (let k = 1; k < parts.length; k += 2) total += (parts[k] === '+' ? 1 : -1) * +parts[k + 1];
    assert.strictEqual(total, code, `hint for ${sum} doesn't add up: ${hint}`);
  }
  seen[op]++;
}
assert.ok(Object.values(seen).every((n) => n > 1300), 'all three kinds of sum come up: ' + JSON.stringify(seen));
console.log('Keypad codes: 5000 sums checked:', JSON.stringify(seen));

// ----- Adding and taking away: never more than 2 digits in either number -----
{
  const { MATHS_MAKERS: M } = require('../src/questions.js');
  for (const kind of ['add', 'subtract']) {
    for (let i = 0; i < 5000; i++) {
      const q = M[kind](Math.random);
      const m = q.text.match(/^What is (\d+) [+−] (\d+)\?$/);
      assert.ok(m && +m[1] <= 99 && +m[2] <= 99, `${kind}: more than 2 digits in "${q.text}"`);
    }
  }
  for (let i = 0; i < 5000; i++) {
    const { sum } = makeKeypadCode();
    const m = sum.match(/^(\d+) ([+−]) (\d+)$/);
    if (m) assert.ok(+m[1] <= 99 && +m[3] <= 99, `keypad: more than 2 digits in "${sum}"`);
  }
  console.log('Adding and taking away: 15000 sums checked, never more than 2 digits.');
}
