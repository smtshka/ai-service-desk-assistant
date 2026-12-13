import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeTicket, getKnowledgeBase } from './engine.js';
import { createTicket, listTickets, updateTicket } from './store.js';
import { enhanceWithLlm } from './llm.js';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw new Error('Слишком большой запрос');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

// Short-lived local previews preserve the draft the user actually reviewed.
const previews = new Map();
const previewTtlMs = 10 * 60 * 1000;
const maxPreviews = 100;

function fingerprint(data) {
  return createHash('sha256').update(JSON.stringify([
    data.title, data.description,
    typeof data.requester === 'string' ? data.requester.trim().slice(0, 100) : '',
    ['Портал', 'Почта', 'Телефон'].includes(data.channel) ? data.channel : 'Не указан'
  ])).digest('hex');
}

function rememberPreview(data, analysis) {
  const now = Date.now();
  for (const [id, entry] of previews) if (entry.expiresAt <= now) previews.delete(id);
  while (previews.size >= maxPreviews) previews.delete(previews.keys().next().value);
  const id = randomUUID();
  previews.set(id, { fingerprint: fingerprint(data), analysis, expiresAt: now + previewTtlMs });
  return id;
}

function consumePreview(data) {
  const entry = previews.get(data.previewId);
  if (!entry || entry.expiresAt <= Date.now() ||
      entry.fingerprint !== fingerprint(data)) {
    throw new Error('Предпросмотр устарел или заявка изменена. Повторите анализ.');
  }
  previews.delete(data.previewId);
  return entry.analysis;
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') return json(res, 200, { status: 'ok', mode: process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL ? 'hybrid' : 'local', version: '1.0.0' });
  if (req.method === 'GET' && url.pathname === '/api/tickets') return json(res, 200, { items: listTickets() });
  if (req.method === 'GET' && url.pathname === '/api/knowledge') return json(res, 200, { items: getKnowledgeBase() });
  if (req.method === 'POST' && url.pathname === '/api/analyze') {
    const data = await body(req);
    const analysis = await enhanceWithLlm(analyzeTicket(data));
    return json(res, 200, { ...analysis, previewId: rememberPreview(data, analysis) });
  }
  if (req.method === 'POST' && url.pathname === '/api/tickets') {
    const data = await body(req);
    const analysis = data?.previewId !== undefined ? consumePreview(data) : await enhanceWithLlm(analyzeTicket(data));
    return json(res, 201, createTicket(data, analysis));
  }
  const match = url.pathname.match(/^\/api\/tickets\/(SD-\d+)$/);
  if (req.method === 'PATCH' && match) {
    const ticket = updateTicket(match[1], await body(req));
    return ticket ? json(res, 200, ticket) : json(res, 404, { error: 'Заявка не найдена' });
  }
  return json(res, 404, { error: 'Маршрут не найден' });
}

async function staticFile(res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const safe = normalize(relative).replace(/^(\.\.[/\\])+/, '');
  const path = join(root, safe);
  if (!path.startsWith(root)) return json(res, 403, { error: 'Доступ запрещён' });
  try {
    const file = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' });
    res.end(file);
  } catch {
    const fallback = await readFile(join(root, 'index.html'));
    res.writeHead(200, { 'Content-Type': types['.html'] });
    res.end(fallback);
  }
}

export async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else await staticFile(res, url.pathname);
  } catch (error) {
    json(res, error instanceof SyntaxError ? 400 : 422, { error: error.message || 'Ошибка обработки запроса' });
  }
}

export const server = createServer(handleRequest);

if (process.env.NODE_ENV !== 'test') server.listen(port, host, () => console.log(`AI Service Desk Assistant: http://${host}:${port}`));
