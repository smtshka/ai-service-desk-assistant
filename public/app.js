const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
let lastAnalysis = null;
let lastAnalyzedInput = null;
let saving = false;
let tickets = [];

const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' })[char]);

async function request(path, options = {}) {
  const response = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

function showView(name) {
  $$('.view').forEach(view => view.classList.toggle('active', view.id === `${name}-view`));
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.view === name));
  const titles = { dashboard: 'Добрый день, Степан', assistant: 'AI-помощник', tickets: 'Очередь заявок', knowledge: 'База знаний' };
  $('#page-title').textContent = titles[name];
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function statusClass(status) {
  if (status === 'Новая') return 'new';
  if (status === 'Нужна проверка') return 'review';
  if (status.includes('Ожидает')) return 'wait';
  return '';
}

function ticketHtml(ticket) {
  const analysis = ticket.analysis || {};
  const category = analysis.category || 'Общее обращение';
  const priority = analysis.priority?.code || (ticket.id === 'SD-1041' ? 'P1' : ticket.id === 'SD-1042' ? 'P2' : 'P3');
  const symbol = category.includes('безопас') || ticket.title.includes('Подозр') ? '⚑' : category.includes('Сеть') || ticket.title.includes('VPN') ? '⌁' : category.includes('Доступ') || ticket.title.includes('учёт') ? '⌾' : '◇';
  return `<div class="ticket-row"><div class="ticket-symbol">${symbol}</div><div class="ticket-title"><strong>${escapeHtml(ticket.title)}</strong><span>${ticket.id} · ${escapeHtml(ticket.requester)} · ${escapeHtml(category)}${ticket.channel ? ` · ${escapeHtml(ticket.channel)}` : ''}</span></div><span class="status ${statusClass(ticket.status)}">${escapeHtml(ticket.status)}</span><span class="priority ${priority.toLowerCase()}">${priority}</span>${ticket.status === 'Нужна проверка' ? `<button data-review="${escapeHtml(ticket.id)}" aria-label="Подтвердить проверку">✓</button>` : ''}</div>`;
}

async function loadTickets() {
  ({ items: tickets } = await request('/api/tickets'));
  const html = tickets.map(ticketHtml).join('');
  $('#ticket-list').innerHTML = html;
  $('#ticket-list-full').innerHTML = html;
  $('#ticket-count').textContent = tickets.length;
  $('#open-metric').textContent = tickets.filter(ticket => ticket.status !== 'Закрыта').length;
  $$('[data-review]').forEach(button => button.onclick = async () => {
    if (!window.confirm('Подтвердить, что специалист проверил заявку?')) return;
    try {
      await request(`/api/tickets/${button.dataset.review}`, { method: 'PATCH', body: JSON.stringify({ status: 'В работе', action: 'Проверено специалистом' }) });
      await loadTickets();
      toast('Проверка отмечена');
    } catch (error) { toast(error.message, false); }
  });
}

async function loadKnowledge() {
  const { items } = await request('/api/knowledge');
  const render = filter => {
    const query = filter.toLowerCase();
    $('#knowledge-grid').innerHTML = items.filter(item => `${item.title} ${item.category} ${item.tags.join(' ')}`.toLowerCase().includes(query)).map(item => `<article class="kb-card"><span>${escapeHtml(item.id)} · ${escapeHtml(item.category)}</span><h3>${escapeHtml(item.title)}</h3><p>${item.tags.map(tag => `#${escapeHtml(tag)}`).join(' ')}</p><ol>${item.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol></article>`).join('');
  };
  render('');
  $('#kb-search').addEventListener('input', event => render(event.target.value));
}

function renderResult(result) {
  const el = $('#analysis-results');
  el.classList.remove('empty');
  el.innerHTML = `<div class="result-head"><div><h3>Рекомендация готова</h3><p>Проверьте вывод перед сохранением · ${escapeHtml(({ local: 'локальный режим', hybrid: 'LLM-режим', 'local-fallback': 'локальный резерв' })[result.processingMode] || 'локальный режим')}</p></div><div class="confidence"><strong>${result.needsHumanReview ? 'Проверить' : 'Предложение'}</strong><span>статус рекомендации</span></div></div>
    <div class="result-tags"><div class="result-tag"><span>КАТЕГОРИЯ</span><strong>${escapeHtml(result.category)}</strong></div><div class="result-tag"><span>ПРИОРИТЕТ / SLA</span><strong class="priority ${result.priority.code.toLowerCase()}">${result.priority.code} · ${result.priority.slaHours} ч</strong></div><div class="result-tag"><span>МАРШРУТ</span><strong>${escapeHtml(result.team)}</strong></div></div>
    <div class="security-note"><b>Маскирование известных форматов.</b> Скрыто фрагментов: ${result.redaction.findings.reduce((sum, item) => sum + item.count, 0)}. Используйте только вымышленные данные.</div>
    ${result.needsHumanReview ? '<div class="warning">⚠ Нужна обязательная проверка специалистом: недостаточно данных, неоднозначная категория или критический инцидент.</div>' : ''}
    <div class="result-section"><h4>Подходящие инструкции</h4>${result.knowledge.length ? result.knowledge.map(article => `<div class="article"><div><strong>${escapeHtml(article.title)}</strong><span>${escapeHtml(article.id)} · ${escapeHtml(article.category)}</span></div><em>${escapeHtml(article.matchScore ?? article.relevance)} балл. правил</em></div>`).join('') : '<div class="security-note">Точного совпадения нет — соберите дополнительные данные.</div>'}</div>
    <div class="result-section"><h4>Черновик ответа</h4><div class="draft">${escapeHtml(result.draft)}</div></div>
    <div class="result-actions"><button class="copy-draft">Копировать ответ</button><button class="save-ticket">Сохранить заявку</button></div>`;
  el.querySelector('.copy-draft').onclick = async () => { await navigator.clipboard.writeText(result.draft); toast('Черновик скопирован'); };
  el.querySelector('.save-ticket').onclick = saveTicket;
}

async function analyze(event) {
  event.preventDefault();
  const button = $('.analyze-button');
  if (button.disabled || saving) return;
  lastAnalysis = null;
  lastAnalyzedInput = null;
  button.disabled = true;
  button.innerHTML = '<span>✦</span> Анализируем…';
  try {
    const data = Object.fromEntries(new FormData(event.currentTarget));
    lastAnalysis = await request('/api/analyze', { method: 'POST', body: JSON.stringify(data) });
    lastAnalyzedInput = data;
    renderResult(lastAnalysis);
  } catch (error) { toast(error.message, false); }
  finally { button.disabled = false; button.innerHTML = '<span>✦</span> Проанализировать заявку <kbd>Ctrl ↵</kbd>'; }
}

async function saveTicket() {
  if (saving) return;
  const data = Object.fromEntries(new FormData($('#ticket-form')));
  if (!lastAnalysis?.previewId || ['title', 'description', 'requester', 'channel'].some(key => data[key] !== lastAnalyzedInput?.[key])) {
    toast('Заявка изменилась. Повторите анализ.', false);
    return;
  }
  saving = true;
  const button = $('.save-ticket');
  if (button) button.disabled = true;
  try {
    const created = await request('/api/tickets', { method: 'POST', body: JSON.stringify({ ...data, previewId: lastAnalysis.previewId }) });
    lastAnalysis = null;
    lastAnalyzedInput = null;
    toast(`${created.id} сохранена`);
    await loadTickets();
    showView('tickets');
  } catch (error) { toast(error.message, false); }
  finally { saving = false; if (button) button.disabled = false; }
}

function toast(message, success = true) {
  const el = $('#toast');
  el.querySelector('span').textContent = success ? '✓' : '!';
  el.querySelector('p').textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function sample(type) {
  const values = {
    vpn: ['VPN не подключается после обновления', 'После обновления ноутбука VPN не подключается, появляется ошибка DNS. Невозможно работать. Моя почта user@example.com.'],
    security: ['Подозрительное письмо', 'Получил письмо с архивом и ссылкой, перешёл по ссылке. Возможна компрометация учётной записи, пароль: Summer2026.'],
    access: ['Заблокирована учётная запись', 'После нескольких попыток входа доменная учётная запись заблокирована. Нужен доступ к рабочей системе.']
  };
  [$('#title').value, $('#description').value] = values[type];
}

$$('.nav-item').forEach(item => item.addEventListener('click', () => showView(item.dataset.view)));
$('#new-ticket').onclick = $('#open-assistant').onclick = $('#ticket-from-list').onclick = () => showView('assistant');
$('#all-tickets').onclick = () => showView('tickets');
$('#ticket-form').addEventListener('submit', analyze);
$$('.sample').forEach(button => button.onclick = () => sample(button.dataset.sample));
$$('[data-prefill]').forEach(button => button.onclick = () => { showView('assistant'); $('#title').value = 'Массовая проблема с VPN'; $('#description').value = button.dataset.prefill; });
document.addEventListener('keydown', event => { if (event.ctrlKey && event.key === 'Enter' && $('#assistant-view').classList.contains('active')) $('#ticket-form').requestSubmit(); });

Promise.all([loadTickets(), loadKnowledge()]).catch(error => toast(error.message, false));
