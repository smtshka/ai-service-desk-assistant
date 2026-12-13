import { readFile } from 'node:fs/promises';
import { analyzeTicket } from '../src/engine.js';

const cases = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
let categoryCorrect = 0, priorityCorrect = 0, jointCorrect = 0;
const errors = [];
for (const item of cases) {
  const result = analyzeTicket(item);
  const categoryOK = result.category === item.expected.category;
  const priorityOK = result.priority.code === item.expected.priority;
  categoryCorrect += Number(categoryOK);
  priorityCorrect += Number(priorityOK);
  jointCorrect += Number(categoryOK && priorityOK);
  if (!categoryOK || !priorityOK) errors.push({
    id: item.id, expected: item.expected,
    actual: { category: result.category, priority: result.priority.code }
  });
}
console.log(JSON.stringify({
  dataset: 'hand-authored synthetic smoke cases; not an independent benchmark',
  total: cases.length, categoryCorrect, priorityCorrect, jointCorrect,
  categoryAccuracy: categoryCorrect / cases.length,
  priorityAccuracy: priorityCorrect / cases.length,
  jointAccuracy: jointCorrect / cases.length, errors
}, null, 2));
