import { analyzeTicket } from '../src/engine.js';

const scenarios = {
  vpn: { title: 'VPN не подключается', description: 'После обновления ошибка DNS. Вымышленная почта demo@example.com.' },
  security: { title: 'Подозрение на фишинг', description: 'Получено фишинговое письмо. Возможна компрометация учётной записи.' },
  access: { title: 'Заблокирована учётная запись', description: 'Не удаётся выполнить вход, забыли пароль.' }
};
const el = id => document.getElementById(id);
function current() { return scenarios[el('scenario').value]; }
function reset() {
  const { title, description } = current();
  el('input').textContent = title + '\n\n' + description;
  el('result').hidden = true;
  el('status').textContent = 'Заявка готова к анализу.';
  el('approve').disabled = false;
}
el('scenario').addEventListener('change', reset);
el('analyze').addEventListener('click', () => {
  const r = analyzeTicket(current());
  el('status').textContent = r.needsHumanReview ? 'Нужна проверка специалистом' : 'Рекомендация готова';
  el('route').textContent = r.category + ' · ' + r.priority.code + ' · ' + r.team;
  el('mask').textContent = 'Скрыто известных форматов: ' + r.redaction.findings.reduce((n, item) => n + item.count, 0);
  el('knowledge').replaceChildren(...r.knowledge.map(article => {
    const li = document.createElement('li');
    li.textContent = article.id + ' — ' + article.title;
    return li;
  }));
  el('draft').textContent = r.draft;
  el('result').hidden = false;
  el('approve').disabled = false;
});
el('approve').addEventListener('click', () => {
  el('status').textContent = 'Проверка отмечена в текущей вкладке.';
  el('approve').disabled = true;
});
reset();
