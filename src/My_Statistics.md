# My Statistics

Лично **ваша** статистика взаимодействия с сайтом. Данные хранятся в **вашем** браузере в localStorage и "никому" не передаются, ваши голосовые записи обрабатывает **ваш** браузер.

## Daily activity

Установите количество упражнений, слов и озвученных субтитров для достижения ваших ежедневных целей.

<div id="daily_activity_settings"></div>
 
<details>
<summary>Ежедневная активность учитывается в четырёх направлениях</summary>

> [!NOTE]
> - **Grammar** — правильно выполненные упражнения `Exercise:...` на страницах грамматики.
> - **Words** — правильные ответы [на странице изучения слов](daily_practice/practice_understanding_words.md) в трёх равнозначных категориях: `En to Ru`, `Ru to En` и `Associations`.
> - **Speaking** — правильно произнесённые или написанные субтитры [на страницах аудиокниг](listen/A1/Intoduction.md) в режиме `Manual with record`. Каждый субтитр засчитывается только один раз в день.
> - **Plans** — пять написанных или произнесённых ответов для одного глагола на странице [Practice your plans](daily_practice/practice_your_plans.md). Каждый глагол засчитывается один раз в день. Ответы должны быть заполнены, автоматическая проверка грамматики не выполняется.
>
> Все четыре направления имеют одинаковый вес. Для достижения 100% ежедневной активности необходимо выполнить цель по каждому направлению.
>
> Вы можете самостоятельно установить дневные цели. Прогресс обнуляется каждый день, настройки сохраняются.

</details>

---

## Activity history

Ваша активность взаимодействия с английским.

Выберите период и наведите курсор или нажмите на день, чтобы увидеть его результаты. Пунктиром отмечены дни до начала сохранения истории.

<div id="daily_activity_history"></div>

---

## Grammar course progress

Грамматические темы открываются последовательно. Для доступа к следующей теме необходимо завершить упражнение **Correct vs. Incorrect** в предыдущей: самостоятельно правильно выполнить все варианты заданий. Ответы с подсказкой не засчитываются, их можно повторить позже.

Прогресс сохраняется между посещениями сайта. Пройденные темы остаются доступными для повторения. Словарь, аудиокниги и ежедневные практики не блокируются.

<div id="grammar_course_progress"></div>

> ... немножко жестоко, но небольшое пассивное давление должно быть: абсолютный доступ обесценивает...

---

## Grammar statistics

Цель - обратить ваше внимание на пробелы в теории.

Здесь отображается накопленная статистика упражнений **Correct vs. Incorrect** по всем грамматическим темам.

Данные хранятся в текущем браузере. Чтобы перенести статистику ошибок на другое устройство или сохранить её резервную копию, используй `Export JSON` и `Import JSON`. Эти кнопки пока не переносят историю ежедневной активности и прогресс открытия грамматических тем.

<div id="grammar_statistics"></div>

<script>
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.globalScriptReady;
        const statistics = new GrammarStatistics({
            container: document.getElementById('grammar_statistics'),
            lesson_links: GrammarAccess.lessonLinks()
        });
        window.addEventListener('storage', () => statistics.refresh());
        window.addEventListener('pageshow', event => {
            if (event.persisted) statistics.refresh();
        });
    } catch (error) {
        document.getElementById('grammar_statistics').textContent = 'Cannot initialize statistics: ' + error.message;
        console.error('Error build:', error);
    }
});
</script>