import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

test('предпросмотр связан с заявителем и каналом', async () => {
  process.env.NODE_ENV = 'test';
  delete process.env.OPENAI_API_KEY;
  const { server } = await import('../src/server.js');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (path, data) => fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const input = { title: 'VPN', description: 'Ошибка DNS при подключении VPN', requester: 'Демо', channel: 'Портал' };
  try {
    const response = await post('/api/analyze', input);
    assert.equal(response.status, 200);
    const { previewId } = await response.json();
    for (const change of [{ requester: 'Другой заявитель' }, { channel: 'Почта' }]) {
      const result = await post('/api/tickets', { ...input, ...change, previewId });
      assert.equal(result.status, 422);
      await result.json();
    }
    const saved = await post('/api/tickets', { ...input, previewId });
    assert.equal(saved.status, 201);
    const ticket = await saved.json();
    assert.equal(ticket.requester, input.requester);
    assert.equal(ticket.channel, input.channel);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
