import { readFile } from 'node:fs/promises';
import { analyzeTicket } from '../src/engine.js';

const challenge = process.argv.includes('--challenge');
const cases = JSON.parse(await readFile(new URL(challenge ? './challenge.json' : './cases.json', import.meta.url), 'utf8'));
let categoryCorrect = 0, priorityCorrect = 0, jointCorrect = 0;
const errors = [];
const categories = new Map();
let falseP1 = 0, nonP1 = 0;
for (const item of cases) {
  const result = analyzeTicket(item);
  const categoryOK = result.category === item.expected.category;
  const priorityOK = result.priority.code === item.expected.priority;
  for (const label of new Set([item.expected.category, result.category])) {
    const m = categories.get(label) ?? { tp: 0, fp: 0, fn: 0 };
    if (item.expected.category === label && result.category === label) m.tp++;
    else if (result.category === label) m.fp++;
    else m.fn++;
    categories.set(label, m);
  }
  if (item.expected.priority !== 'P1') {
    nonP1++;
    if (result.priority.code === 'P1') falseP1++;
  }
  categoryCorrect += Number(categoryOK);
  priorityCorrect += Number(priorityOK);
  jointCorrect += Number(categoryOK && priorityOK);
  if (!categoryOK || !priorityOK) errors.push({
    id: item.id, expected: item.expected,
    actual: { category: result.category, priority: result.priority.code }
  });
}
const ratio = (a, b) => b ? a / b : null;
const perCategory = Object.fromEntries([...categories].map(([label, m]) => [label, {
  ...m, precision: ratio(m.tp, m.tp + m.fp), recall: ratio(m.tp, m.tp + m.fn),
  f1: ratio(2 * m.tp, 2 * m.tp + m.fp + m.fn)
}]));
console.log(JSON.stringify({
  dataset: challenge ? 'synthetic diagnostic cases; not independent or representative' : 'hand-authored synthetic smoke cases; not an independent benchmark',
  total: cases.length, categoryCorrect, priorityCorrect, jointCorrect,
  categoryAccuracy: categoryCorrect / cases.length,
  priorityAccuracy: priorityCorrect / cases.length,
  jointAccuracy: jointCorrect / cases.length, perCategory,
  falseP1, nonP1, p1FalsePositiveRate: ratio(falseP1, nonP1), errors
}, null, 2));

// All smoke cases are regression contracts, not an estimate of real-world quality.
if (!cases.length || (!challenge && errors.length)) process.exitCode = 1;
