export async function enhanceWithLlm(local, input) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model) return { ...local, processingMode: 'local' };

  const prompt = [
    'Подготовь только готовый черновик ответа пользователю на русском языке.',
    'Не выдумывай факты, выполненные проверки и сроки. Не запрашивай пароль или секреты.',
    `Категория: ${local.category}. Приоритет: ${local.priority.code}. Команда: ${local.team}.`,
    `Тема: ${input.title || 'Без названия'}.`,
    `Обезличенное описание: ${local.redaction.masked}.`,
    `Релевантная инструкция: ${local.knowledge[0]?.steps?.join(' ') || 'Нет точного совпадения.'}`
  ].join('\n');

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, instructions: 'Ты — помощник Service Desk. Пиши кратко, безопасно и профессионально.', input: prompt })
    });
    if (!response.ok) throw new Error(`OpenAI API: ${response.status}`);
    const data = await response.json();
    const outputText = data.output?.flatMap(item => item.content ?? []).find(item => item.type === 'output_text')?.text;
    if (!outputText) throw new Error('В ответе модели нет текста');
    return { ...local, draft: outputText.trim(), processingMode: 'hybrid' };
  } catch (error) {
    console.warn(`LLM fallback: ${error.message}`);
    return { ...local, processingMode: 'local-fallback' };
  }
}
