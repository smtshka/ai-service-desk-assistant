# Evaluation / Оценка качества

Run `npm run evaluate` to print category, priority and joint accuracy on the hand-authored synthetic fixtures in [cases.json](../eval/cases.json). The numerator is the number of exact matches and the denominator is the number of fixtures; each mismatch is printed with expected and actual labels. CI also runs this command.

This is a smoke evaluation of deterministic rules, not an independently labeled benchmark and not a measurement of LLM answer quality. Fixtures were written with knowledge of the system, so results must not be generalized to actual requests. The command reports errors without failing CI solely on a metric threshold; unit and integration tests remain the regression gate.

Для следующего этапа: независимая разметка новых сценариев, оценка точности по категориям, проверка черновиков экспертами, замер времени выполнения задачи. Реальные данные и бизнес-эффект не заявлены.
