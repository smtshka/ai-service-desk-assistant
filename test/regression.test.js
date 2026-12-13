import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTicket, maskSensitive } from '../src/engine.js';

test('явное отрицание и плановое обслуживание не дают P1 сами по себе', () => {
  for (const title of ['Это не фишинг', 'Плановое обновление антивируса', 'Это не вирус, плановая проверка', 'Фишинг не подтвердился', 'Ложное срабатывание антивируса']) {
    const result = analyzeTicket({ title, description: 'Просьба уточнить информацию.' });
    assert.notEqual(result.priority.code, 'P1');
  }
});
test('короткое и неоднозначное обращение требуют проверки', () => {
  for (const title of ['Ошибка', 'Почта и пароль']) {
    assert.equal(analyzeTicket({ title, description: 'Помогите.' }).needsHumanReview, true);
  }
});
test('маскирование синтетических реквизитов и секретов', () => {
  const values = ['4111 1111 1111 1111', '12345678901234567890', '192.0.2.1', 'sk-testsecret', 'Bearer example-token', 'eyJabc.eyJdef.signature'];
  const { masked } = maskSensitive(values.join('; '));
  for (const value of values) assert.ok(!masked.includes(value), value);
  for (const marker of ['[CARD]', '[ACCOUNT]', '[IP]', '[SECRET]']) assert.ok(masked.includes(marker));
});
