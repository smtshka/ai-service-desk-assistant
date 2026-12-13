import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

process.env.NODE_ENV = 'test';
const { handleRequest } = await import('../src/server.js');

async function request(method, url, payload) {
  const req = Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))]);
  req.method = method;
  req.url = url;
  req.headers = { host: 'localhost', 'content-type': 'application/json' };

  const response = { status: 0, headers: {}, body: Buffer.alloc(0) };
  const chunks = [];
  const res = {
    writeHead(status, headers = {}) {
      response.status = status;
      response.headers = headers;
    },
    end(chunk) {
      if (chunk !== undefined) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      response.body = Buffer.concat(chunks);
    }
  };

  await handleRequest(req, res);
  return response;
}

test('supports the ticket lifecycle through the REST API', async () => {
  const healthResponse = await request('GET', '/api/health');
  assert.equal(healthResponse.status, 200);
  assert.deepEqual(JSON.parse(healthResponse.body), {
    status: 'ok',
    mode: 'local',
    version: '1.0.0'
  });

  const payload = {
    title: 'Подозрительное письмо',
    requester: 'Иван',
    description: 'Получил фишинговое письмо. Почта ivan@example.com, пароль: qwerty123'
  };
  const createResponse = await request('POST', '/api/tickets', payload);
  assert.equal(createResponse.status, 201);
  const ticket = JSON.parse(createResponse.body);
  assert.match(ticket.id, /^SD-\d+$/);
  assert.equal(ticket.status, 'Нужна проверка');
  assert.equal(ticket.analysis.category, 'Информационная безопасность');
  assert.equal(ticket.analysis.priority.code, 'P1');
  assert.equal(ticket.analysis.redaction.masked.includes('ivan@example.com'), false);
  assert.equal(ticket.analysis.redaction.masked.includes('qwerty123'), false);
  assert.equal(ticket.description.includes('ivan@example.com'), false);
  assert.equal(ticket.description.includes('qwerty123'), false);

  const updateResponse = await request('PATCH', `/api/tickets/${ticket.id}`, {
    status: 'В работе',
    action: 'Проверено специалистом'
  });
  assert.equal(updateResponse.status, 200);
  const updated = JSON.parse(updateResponse.body);
  assert.equal(updated.status, 'В работе');
  assert.equal(updated.history.at(-1).action, 'Проверено специалистом');

  const rejected = await request('PATCH', `/api/tickets/${ticket.id}`, { status: 'invalid' });
  assert.equal(rejected.status, 422);
  const pageResponse = await request('GET', '/');
  assert.equal(pageResponse.status, 200);
  assert.match(pageResponse.body.toString('utf8'), /Helio — AI Service Desk/);
});

test('saves the reviewed preview once without generating a different draft', async () => {
  const payload = { title: 'Не работает VPN', description: 'После обновления ошибка DNS' };
  const response = await request('POST', '/api/analyze', payload);
  assert.equal(response.status, 200);
  const preview = JSON.parse(response.body);
  assert.ok(preview.previewId);
  const changed = await request('POST', '/api/tickets', { ...payload, description: 'Изменённый текст', previewId: preview.previewId });
  assert.equal(changed.status, 422);
  const saved = await request('POST', '/api/tickets', { ...payload, previewId: preview.previewId });
  assert.equal(saved.status, 201);
  assert.equal(JSON.parse(saved.body).analysis.draft, preview.draft);
  const duplicate = await request('POST', '/api/tickets', { ...payload, previewId: preview.previewId });
  assert.equal(duplicate.status, 422);
});
