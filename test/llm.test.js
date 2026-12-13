import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTicket } from '../src/engine.js';
import { enhanceWithLlm } from '../src/llm.js';

test('LLM request uses masked context and falls back on provider error', async (t) => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENAI_API_KEY;
  const originalModel = process.env.OPENAI_MODEL;
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.OPENAI_MODEL; else process.env.OPENAI_MODEL = originalModel;
  });
  process.env.OPENAI_API_KEY = 'test-key-not-real';
  process.env.OPENAI_MODEL = 'test-model';
  const analysis = analyzeTicket({ title: 'VPN alice@example.com', description: 'Не работает VPN. пароль: test-secret' });
  let body;
  let signal;
  globalThis.fetch = async (_url, options) => {
    body = JSON.parse(options.body);
    signal = options.signal;
    return { ok: true, json: async () => ({ output: [{ content: [{ type: 'output_text', text: 'Уточните ошибку.' }] }] }) };
  };
  const enhanced = await enhanceWithLlm(analysis);
  assert.equal(enhanced.processingMode, 'hybrid');
  assert.equal(body.store, false);
  assert.ok(signal instanceof AbortSignal);
  assert.ok(!body.input.includes('alice@example.com'));
  assert.ok(!body.input.includes('test-secret'));
  globalThis.fetch = async () => ({ ok: false, status: 429 });
  assert.equal((await enhanceWithLlm(analysis)).processingMode, 'local-fallback');
});
