import kb from '../data/knowledge-base.json' with { type: 'json' };

const rules = [
  { category: 'Информационная безопасность', team: 'SOC / ИБ', words: ['фишинг', 'вирус', 'вредонос', 'взлом', 'утечк', 'компромет', 'подозрительн'] },
  { category: 'Доступ и учётные записи', team: 'IAM / Service Desk', words: ['парол', 'учетн', 'учётн', 'авторизац', 'вход', 'доступ', 'заблокирован'] },
  { category: 'Сеть и VPN', team: 'Сетевая команда', words: ['vpn', 'сеть', 'интернет', 'dns', 'маршрут', 'подключ', 'пинг'] },
  { category: 'Почта и коммуникации', team: 'Почтовая команда', words: ['почт', 'письм', 'outlook', 'smtp', 'imap', 'ящик'] },
  { category: 'Печать и периферия', team: 'Workplace', words: ['принтер', 'печать', 'сканер', 'драйвер', 'клавиатур', 'мышь'] },
  { category: 'Программное обеспечение', team: 'Поддержка приложений', words: ['приложен', 'программ', 'ошибка', 'запуск', 'обновлен', 'лиценз', 'завис'] }
];

const urgent = ['не работает у всех', 'массов', 'простой', 'критич', 'срочно', 'production', 'прод', 'останов'];
const high = ['руководител', 'несколько пользователей', 'невозможно работать', 'нет доступа', 'инцидент'];
const security = ['фишинг', 'вирус', 'взлом', 'утечк', 'компромет'];

export function maskSensitive(text = '') {
  const findings = [];
  let masked = String(text);
  const patterns = [
    { type: 'bearer', regex: /\bBearer\s+[A-Za-z0-9._~+\/=-]+/gi, value: 'Bearer [SECRET]' },
    { type: 'jwt', regex: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, value: '[SECRET]' },
    { type: 'providerKey', regex: /\b(?:sk-[A-Za-z0-9_-]{8,}|gh[pousr]_[A-Za-z0-9_]{12,})\b/g, value: '[SECRET]' },
    { type: 'account', regex: /(?<!\d)\d{20}(?!\d)/g, value: '[ACCOUNT]' },
    { type: 'card', regex: /(?<!\d)(?:\d[ -]?){12,18}\d(?![ -]?\d)/g, value: '[CARD]' },
    { type: 'ipv4', regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, value: '[IP]' },
    { type: 'email', regex: /[\w.+-]+@[\w.-]+\.[A-Za-zА-Яа-я]{2,}/gu, value: '[EMAIL]' },
    { type: 'phone', regex: /(?:\+7|8)[\s()-]*\d{3}[\s()-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/g, value: '[PHONE]' },
    { type: 'password', regex: /((?:пароль|password|pwd)\s*[:=]\s*)\S+/giu, value: '$1[PASSWORD]' },
    { type: 'token', regex: /((?:token|api[_ -]?key|токен)\s*[:=]\s*)\S+/giu, value: '$1[SECRET]' }
  ];
  for (const pattern of patterns) {
    let count = 0;
    masked = masked.replace(pattern.regex, (...args) => {
      count += 1;
      return pattern.value.includes('$1') ? pattern.value.replace('$1', args[1]) : pattern.value;
    });
    if (count) findings.push({ type: pattern.type, count });
  }
  return { masked, findings };
}

function tokenize(text) {
  return String(text).toLowerCase().replace(/ё/g, 'е').match(/[a-zа-я0-9]{3,}/g) ?? [];
}

function classify(text) {
  const normalized = text.toLowerCase();
  const scored = rules.map(rule => ({
    ...rule,
    score: rule.words.reduce((sum, word) => sum + (normalized.includes(word) ? 1 : 0), 0)
  })).sort((a, b) => b.score - a.score);
  const best = scored[0];
  return best.score ? { ...best, ambiguous: scored[1].score === best.score } : { category: 'Общее обращение', team: 'Service Desk L1', score: 0, ambiguous: true };
}

function priorityFor(text, category) {
  const normalized = text.toLowerCase();
  // Explicit negation or scheduled antivirus maintenance alone is not evidence of an incident.
  const signals = normalized.replace(/(?:это\s+)?не\s+фишинг(?:[а-яё]*)/gu, '')
    .replace(/планов[а-яё]*\s+обновлен[а-яё]*\s+антивирус[а-яё]*/gu, '');
  if (security.some(word => signals.includes(word))) return { code: 'P1', label: 'Критический', slaHours: 1, reason: 'Есть признаки ИБ-инцидента' };
  if (urgent.some(word => normalized.includes(word))) return { code: 'P1', label: 'Критический', slaHours: 1, reason: 'Массовый сбой или простой' };
  if (high.some(word => normalized.includes(word))) return { code: 'P2', label: 'Высокий', slaHours: 4, reason: 'Работа пользователя существенно ограничена' };
  if (category === 'Общее обращение') return { code: 'P4', label: 'Низкий', slaHours: 24, reason: 'Влияние на работу не подтверждено' };
  return { code: 'P3', label: 'Средний', slaHours: 8, reason: 'Локальный инцидент без признаков массового влияния' };
}

function retrieve(text, category) {
  const tokens = new Set(tokenize(text));
  return kb.map(article => {
    const tagScore = article.tags.reduce((sum, tag) => sum + [...tokens].some(token => token.includes(tag) || tag.includes(token)) * 3, 0);
    const titleTokens = tokenize(article.title);
    const titleScore = titleTokens.reduce((sum, token) => sum + (tokens.has(token) ? 1 : 0), 0);
    const categoryBoost = article.category === category ? 4 : 0;
    return { ...article, score: tagScore + titleScore + categoryBoost };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
}

function confidence(categoryScore, articles) {
  const raw = 0.54 + Math.min(categoryScore, 3) * 0.1 + (articles[0]?.score ?? 0) * 0.018;
  return Math.min(0.96, Number(raw.toFixed(2)));
}

function buildDraft({ title, category, priority, articles, masked }) {
  const steps = articles[0]?.steps?.slice(0, 3) ?? [
    'Уточнить время возникновения и точный текст ошибки.',
    'Проверить воспроизводимость и число затронутых пользователей.',
    'Приложить безопасный диагностический журнал без секретов.'
  ];
  return [
    'Здравствуйте!',
    '',
    `Заявка «${title || 'Без названия'}» зарегистрирована как «${category}» с приоритетом ${priority.code}.`,
    'Для первичной диагностики, пожалуйста:',
    ...steps.map((step, index) => `${index + 1}. ${step}`),
    '',
    `Обезличенное описание: ${masked}`,
    '',
    'Если ситуация изменилась или затронула других пользователей, сообщите об этом в заявке.',
    '',
    'С уважением,\nService Desk'
  ].join('\n');
}

export function analyzeTicket(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Ожидается объект заявки');
  if (typeof input.title !== 'string' || typeof input.description !== 'string') throw new Error('Тема и описание должны быть строками');
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) throw new Error('Тема заявки обязательна');
  if (title.length > 200 || description.length > 10000) throw new Error('Превышена длина темы или описания');
  if (!description) throw new Error('Описание заявки обязательно');
  const fullText = `${title}. ${description}`;
  const titleRedaction = maskSensitive(title);
  const descriptionRedaction = maskSensitive(description);
  const redaction = { masked: descriptionRedaction.masked, maskedTitle: titleRedaction.masked, findings: [...titleRedaction.findings, ...descriptionRedaction.findings] };
  const classification = classify(fullText);
  const priority = priorityFor(fullText, classification.category);
  const articles = retrieve(fullText, classification.category);
  const result = {
    category: classification.category,
    team: classification.team,
    priority,
    confidence: confidence(classification.score, articles),
    redaction,
    knowledge: articles.map(({ score, ...article }) => ({ ...article, relevance: Math.min(99, 55 + score * 5) })),
    needsHumanReview: classification.score < 2 || classification.ambiguous || priority.code === 'P1'
  };
  result.draft = buildDraft({ title: redaction.maskedTitle, category: result.category, priority, articles, masked: redaction.masked });
  return result;
}

export function getKnowledgeBase() {
  return kb;
}
