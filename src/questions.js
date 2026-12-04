// Neon Rooftops: the questions.
// Each question is randomly maths or general knowledge.
// Maths questions are made up by the computer, so they never run out.
// General-knowledge questions come from the list in knowledge.js.
// Each question has 3 answers: one right and two wrong. The wrong ones are close
// to the right one (for 7 × 8: 56, 54 or 63), so you can't just spot the odd one out.
//
// A question looks like: { text: 'What is 7 × 8?', choices: ['54', '56', '63'], answer: 1 }
// (answer is the position of the right choice: 0, 1 or 2).

// A whole number from min to max (including both).
function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function pickOne(random, list) {
  return list[Math.floor(random() * list.length)];
}

// Shuffle a list into a random order.
function shuffled(random, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// How far a wrong answer may be from the right one: up to 10 away, or 60% for bigger answers.
function closeEnough(answer) {
  return Math.max(10, answer * 0.6);
}

// Turn a right answer and some "near miss" ideas into a finished question.
// Wrong answers must be different from the right one, from each other, and above zero.
function makeChoices(random, text, answer, nearMisses) {
  const wrong = [];
  for (const candidate of shuffled(random, nearMisses)) {
    const close = Math.abs(candidate - answer) <= closeEnough(answer);
    if (candidate > 0 && close && candidate !== answer && !wrong.includes(candidate)) wrong.push(candidate);
    if (wrong.length === 2) break;
  }
  // Just in case: fill up with answers one or two away.
  for (let step = 1; wrong.length < 2; step++) {
    for (const candidate of [answer + step, answer - step]) {
      if (wrong.length < 2 && candidate > 0 && !wrong.includes(candidate)) wrong.push(candidate);
    }
  }
  const choices = shuffled(random, [answer, ...wrong]);
  return { text, choices: choices.map(String), answer: choices.indexOf(answer), kind: 'maths' };
}

// The kinds of maths question, for ages 8 to 10.
const MATHS_MAKERS = {
  // Times tables, mostly up to 10 × 10, sometimes up to 12.
  times(random) {
    const a = randomInt(random, 2, random() < 0.8 ? 10 : 12);
    const b = randomInt(random, 2, 10);
    const answer = a * b;
    return makeChoices(random, `What is ${a} × ${b}?`, answer, [
      answer + a, answer - a, answer + b, answer - b, answer + 1, answer - 2, answer + 2,
    ]);
  },

  // Dividing: the times tables backwards.
  divide(random) {
    const b = randomInt(random, 2, 10);
    const answer = randomInt(random, 2, 10);
    return makeChoices(random, `What is ${answer * b} ÷ ${b}?`, answer, [answer + 1, answer - 1, answer + 2, answer - 2]);
  },

  // Adding two-digit numbers (never more than 2 digits each).
  add(random) {
    const a = randomInt(random, 15, 99);
    const b = randomInt(random, 12, 99);
    const answer = a + b;
    return makeChoices(random, `What is ${a} + ${b}?`, answer, [answer + 10, answer - 10, answer + 1, answer - 1, answer + 2]);
  },

  // Taking away (two-digit numbers, and the answer is never below zero).
  subtract(random) {
    const a = randomInt(random, 30, 99);
    const b = randomInt(random, 11, a - 5);
    const answer = a - b;
    return makeChoices(random, `What is ${a} − ${b}?`, answer, [answer + 10, answer - 10, answer + 1, answer - 1, answer + 2]);
  },

  // Simple fractions of a number: a half, a third, a quarter, a fifth or a tenth.
  fraction(random) {
    const [name, parts] = pickOne(random, [['half', 2], ['third', 3], ['quarter', 4], ['fifth', 5], ['tenth', 10]]);
    const answer = randomInt(random, 2, 12);
    const whole = answer * parts;
    // Near misses: using the wrong fraction is a common mistake, plus one or two either side.
    // (Only ones that are close, or they'd stick out as the odd one out.)
    const otherParts = [2, 3, 4, 5, 10]
      .filter((p) => p !== parts && whole % p === 0)
      .map((p) => whole / p)
      .filter((n) => Math.abs(n - answer) <= closeEnough(answer));
    const text = name === 'half' ? `What is half of ${whole}?` : `What is a ${name} of ${whole}?`;
    return makeChoices(random, text, answer, [...otherParts, answer + 1, answer - 1, answer + 2]);
  },
};

// How often each kind is picked (bigger = more often).
const MATHS_WEIGHTS = { times: 4, divide: 2, add: 3, subtract: 2, fraction: 2 };

function makeMathsQuestion(random = Math.random) {
  const kinds = Object.keys(MATHS_WEIGHTS);
  let roll = random() * kinds.reduce((sum, k) => sum + MATHS_WEIGHTS[k], 0);
  for (const kind of kinds) {
    roll -= MATHS_WEIGHTS[kind];
    if (roll < 0) return MATHS_MAKERS[kind](random);
  }
  return MATHS_MAKERS.times(random);
}

// Turn one entry from the general-knowledge list into a question with shuffled buttons.
function makeKnowledgeQuestion(random, entry) {
  const choices = shuffled(random, entry.a);
  return { text: entry.q, choices, answer: choices.indexOf(entry.a[0]), kind: 'knowledge', topic: entry.topic };
}

// What share of questions are general knowledge (the rest are maths).
const KNOWLEDGE_SHARE = 0.7;
// Maths sums are made fresh each time (there are thousands), so the bank remembers this
// many of the last ones asked, and starts the list afresh once it's full.
const MATHS_REMEMBERED = 500;

// Where the bank remembers which questions it has asked, so they aren't asked again until
// they've all been asked, even after closing the game. (In the browser: localStorage. If
// saving isn't allowed, it just forgets when the game closes.)
const QUESTION_HISTORY_KEYS = { knowledge: 'neonRooftops.knowledgeAsked', maths: 'neonRooftops.mathsAsked' };
const browserStore = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
      return [];
    }
  },
  set(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (e) {
      // Not saved: the game still works.
    }
  },
};
const memoryStore = () => {
  const saved = {};
  return { get: (key) => saved[key] || [], set: (key, list) => (saved[key] = list) };
};

// Hands out questions: mostly general knowledge, some maths.
// No question is asked again until every one has been asked; then they're all available again.
class QuestionBank {
  constructor(random = Math.random, knowledge = typeof KNOWLEDGE_QUESTIONS !== 'undefined' ? KNOWLEDGE_QUESTIONS : [], store = typeof localStorage !== 'undefined' ? browserStore : memoryStore()) {
    this.random = random;
    this.knowledge = knowledge;
    this.store = store;
  }

  next() {
    if (this.knowledge.length && this.random() < KNOWLEDGE_SHARE) return this.nextKnowledge();
    return this.nextMaths();
  }

  // A general-knowledge question that hasn't been asked yet (in this round of all of them).
  nextKnowledge() {
    let asked = this.store.get(QUESTION_HISTORY_KEYS.knowledge);
    let left = this.knowledge.filter((entry) => !asked.includes(entry.q));
    if (!left.length) {
      // Every question has been asked: they're all available again.
      asked = [];
      left = this.knowledge.slice();
    }
    const entry = left[Math.floor(this.random() * left.length)];
    this.store.set(QUESTION_HISTORY_KEYS.knowledge, asked.concat(entry.q));
    return makeKnowledgeQuestion(this.random, entry);
  }

  // A maths question that isn't one of the last ones asked.
  nextMaths() {
    let asked = this.store.get(QUESTION_HISTORY_KEYS.maths);
    if (asked.length >= MATHS_REMEMBERED) asked = [];
    let question;
    for (let tries = 0; tries < 50; tries++) {
      question = makeMathsQuestion(this.random);
      if (!asked.includes(question.text)) break;
    }
    this.store.set(QUESTION_HISTORY_KEYS.maths, asked.concat(question.text));
    return question;
  }
}

// Let Node.js (used for the tests) load this file too. Browsers ignore this.
if (typeof module !== 'undefined') {
  module.exports = { makeMathsQuestion, makeKnowledgeQuestion, MATHS_MAKERS, QuestionBank, KNOWLEDGE_SHARE, MATHS_REMEMBERED, memoryStore };
}
