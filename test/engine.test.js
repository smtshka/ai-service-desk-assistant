import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTicket, maskSensitive } from '../src/engine.js';

test('masks email, phone and password', () => {
  const result = maskSensitive('Почта user@example.com, +7 (999) 123-45-67, пароль: qwerty');
  assert.equal(result.masked.includes('user@example.com'), false);
  assert.equal(result.masked.includes('qwerty'), false);
  assert.match(result.masked, /\[EMAIL\]/);
  assert.match(result.masked, /\[PHONE\]/);
  assert.match(result.masked, /\[PASSWORD\]/);
});

test('routes phishing to security as P1', () => {
  const result = analyzeTicket({ title: 'Фишинг', description: 'Открыл подозрительную ссылку, возможна компрометация' });
  assert.equal(result.category, 'Информационная безопасность');
  assert.equal(result.priority.code, 'P1');
  assert.equal(result.team, 'SOC / ИБ');
  assert.equal(result.needsHumanReview, true);
});

test('routes VPN incident and retrieves relevant article', () => {
  const result = analyzeTicket({ title: 'VPN', description: 'После обновления VPN не подключается, ошибка DNS' });
  assert.equal(result.category, 'Сеть и VPN');
  assert.equal(result.knowledge[0].id, 'KB-002');
  assert.ok(result.matchedRuleCount >= 2);
  assert.ok(result.knowledge[0].matchScore > 0);
  assert.equal('confidence' in result, false);
});

test('rejects empty descriptions', () => {
  assert.throws(() => analyzeTicket({ title: 'Пусто', description: ' ' }), /обязательно/);
});


test('redacts ticket title in the local draft and model context', () => {
  const result = analyzeTicket({ title: 'VPN user@example.com', description: 'Не подключается VPN' });
  assert.equal(result.redaction.maskedTitle, 'VPN [EMAIL]');
  assert.ok(!result.draft.includes('user@example.com'));
});

test('rejects invalid input types and blank title', () => {
  assert.throws(() => analyzeTicket({ title: 123, description: 'VPN' }), /строками/);
  assert.throws(() => analyzeTicket({ title: ' ', description: 'VPN' }), /обязательна/);
});
