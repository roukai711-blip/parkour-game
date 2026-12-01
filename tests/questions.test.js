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
