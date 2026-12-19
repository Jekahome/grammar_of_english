# My Statistics

> [!IMPORTANT]
> Лично **ваша** статистика взаимодействия с сайтом. Данные хранятся в [localStorage](https://developer.mozilla.org/es/docs/Web/API/Window/localStorage) **вашего** браузера и "никому" не передаются, ваши голосовые записи обрабатывает **ваш** браузер.

## Daily activity

> [!INFO]
> Установите количество упражнений, слов и озвученных субтитров для достижения ваших ежедневных целей.

<div id="daily_activity_settings"></div>
 
<details>
<summary><b>Ежедневная активность учитывается в пяти направлениях</b></summary>

> [!NOTE]
> - **Grammar** — правильно выполненные упражнения `Exercise:...` на страницах грамматики.
> - **Words** — правильные ответы [на странице изучения слов](daily_practice/practice_understanding_words.md) в трёх равнозначных категориях: `En to Ru`, `Ru to En` и `Associations`.
> - **Speaking** — правильно произнесённые или написанные субтитры [на страницах аудиокниг](listen/A1/Intoduction.md) в режиме `Manual with record`. 
> - **Plans** — пять написанных или произнесённых ответов для одного глагола на странице [Practice your plans](daily_practice/practice_your_plans.md). Каждый глагол засчитывается один раз в день. Ответы должны быть заполнены, автоматическая проверка грамматики не выполняется.
> - **Listening** — правильно выполненные задания без подсказки, на странице [Listening Practice](listen/A1/Topics/Listening_Practice.md).
>
> Все пять направления имеют одинаковый вес. Для достижения 100% ежедневной активности необходимо выполнить цель по каждому направлению.
>

</details>



### 🎁 Daily British Humour

<div id="daily_reward"></div>

---

## Language skills balance — Today

<div id="language_skills_balance"></div>

<details>
<summary>...introduction</summary>

Ежедневная активность показывает, **сколько** вы занимаетеся, но не показывает, **какие** языковые навыки вы при этом развиваете.

Можно выполнить 100% ежедневной активности, ни разу не воспользовавшись микрофоном. Или постоянно читать предложения, вместо того чтобы воспринимать английскую речь на слух.

Этот виджет, показывает процент успешных ответов, в которых использовался соответствующий навык, от числа выполненных заданий, поддерживающих этот навык. 
* Listening — учитывается только при прослушивании английского предложения, без видимого текста примера; 
* Speaking — при успешном голосовом ответе без ручного исправления (браузер может плохо распознавать). 
  
Для "Practice your plans" учитываются заполненные ответы без проверки грамматики.  

</details>

---

## Activity history

> [!INFO]
> Ваша активность взаимодействия с английским.
> 

<div id="daily_activity_history"></div>

---

## Grammar course progress

> [!INFO]
> Грамматические темы открываются последовательно. Для доступа к следующей теме необходимо завершить упражнение **Correct vs. Incorrect** в предыдущей: самостоятельно правильно выполнить все варианты заданий. Ответы с подсказкой не засчитываются, их можно повторить позже.
>
> Прогресс сохраняется между посещениями сайта. Пройденные темы остаются доступными для повторения.  

<div id="grammar_course_progress"></div>

---

## Grammar statistics

> [!INFO]
> Цель - обратить ваше внимание на пробелы в теории. Здесь отображается накопленная статистика упражнений **Correct vs. Incorrect** по всем грамматическим темам.

<details>
<summary>...introduction</summary>

Данные хранятся в текущем браузере. Используйте `Export JSON`, чтобы сохранить резервную копию статистики ошибок, прогресса прохождения грамматических тем (включая частично выполненные задания), истории и текущей ежедневной активности, а также дневных целей. `Import JSON` заменяет данные, содержащиеся в резервной копии. Старые файлы статистики ошибок не изменяют прогресс курса и ежедневную активность.

`Reset statistics` удаляет только статистику ошибок **Correct vs. Incorrect**. Открытые грамматические темы, выполненные задания, история активности и дневные цели сохраняются. Перед импортом рекомендуется сохранить текущую резервную копию и закрыть другие вкладки курса.

</details>
<br>
<div id="grammar_statistics"></div>

<script>
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.globalScriptReady;
        DailyReward.mount();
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