import { maskSensitive } from './engine.js';

const seed = [
  {
    id: 'SD-1042', title: 'Не работает VPN после обновления', requester: 'Анна К.',
    description: 'После обновления ноутбука VPN не подключается, ошибка DNS. Невозможно работать.',
    status: 'В работе', createdAt: '2026-12-13T08:18:00.000Z'
  },
  {
    id: 'SD-1041', title: 'Подозрительное письмо с вложением', requester: 'Илья М.',
    description: 'Получил подозрительное письмо со ссылкой и архивом. Вложение не открывал.',
    status: 'Новая', createdAt: '2026-12-13T07:51:00.000Z'
  },
  {
    id: 'SD-1040', title: 'Заблокирована учётная запись', requester: 'Мария С.',
    description: 'После нескольких попыток входа учётная запись заблокирована.',
    status: 'Ожидает пользователя', createdAt: '2026-12-13T07:10:00.000Z'
  }
];

let counter = 1042;
const tickets = seed.map(ticket => ({ ...ticket, history: [{ at: ticket.createdAt, action: 'Заявка создана' }] }));

export function listTickets() {
  return tickets.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createTicket(data, analysis) {
  counter += 1;
  const now = new Date().toISOString();
  const ticket = {
    id: `SD-${counter}`,
    title: analysis.redaction.maskedTitle,
    requester: typeof data.requester === 'string' ? maskSensitive(data.requester.trim().slice(0, 100)).masked || 'Не указан' : 'Не указан',
    channel: ['Портал', 'Почта', 'Телефон'].includes(data.channel) ? data.channel : 'Не указан',
    description: analysis.redaction.masked,
    status: analysis.needsHumanReview ? 'Нужна проверка' : 'Новая',
    createdAt: now,
    analysis,
    history: [
      { at: now, action: 'Заявка создана' },
      { at: now, action: `AI-анализ: ${analysis.category}, ${analysis.priority.code}` }
    ]
  };
  tickets.push(ticket);
  return ticket;
}

export function updateTicket(id, update) {
  const ticket = tickets.find(item => item.id === id);
  if (!ticket) return null;
  const statuses = ['Новая', 'Нужна проверка', 'В работе', 'Ожидает пользователя', 'Закрыта'];
  if (!update || typeof update !== 'object' || !statuses.includes(update.status)) throw new Error('Недопустимый статус заявки');
  ticket.status = update.status;
  const action = typeof update.action === 'string' && update.action.trim() ? maskSensitive(update.action.trim().slice(0, 300)).masked : 'Решение специалиста сохранено';
  ticket.history.push({ at: new Date().toISOString(), action });
  return ticket;
}
