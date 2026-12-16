# My Statistics

Лично **ваша** статистика взаимодействия с сайтом. Данных хранятся в **вашем** браузере в localStorage и "никому" не передаются, ваши голосовые записи обрабатывает **ваш** браузер.

## Daily activity

Установите количество упражнений, слов и озвученных субтитров для достижения ваших ежедневных целей.

<div id="daily_activity_settings"></div>
 
> [!NOTE]
> Ежедневная активность учитывается в трёх направлениях:
>
> - **Grammar** — правильно выполненные упражнения `Exercise:...` на страницах грамматики.
> - **Words** — правильные ответы [на странице изучения слов](daily_practice/practice_understanding_words.md) в трёх равнозначных категориях: `En to Ru`, `Ru to En` и `Associations`.
> - **Speaking** — правильно произнесённые или написанные субтитры [на страницах аудиокниг](listen/A1/Intoduction.md) в режиме `Manual with record`. Каждый субтитр засчитывается только один раз в день.
> - **Plans** — пять написанных или произнесённых ответов для одного глагола на странице [Practice your plans](daily_practice/practice_your_plans.md). Каждый глагол засчитывается один раз в день. Ответы должны быть заполнены, автоматическая проверка грамматики не выполняется.
>
> Все три направления имеют одинаковый вес. Для достижения 100% ежедневной активности необходимо выполнить цель по каждому направлению.
>
> Вы можете самостоятельно установить дневные цели. Прогресс обнуляется каждый день, настройки сохраняются.

---

## Activity history

Ваша активность взаимодействия с английским.

Выбери период и наведи курсор или нажми на день, чтобы увидеть его результаты. Пунктиром отмечены дни до начала сохранения истории.

<div id="daily_activity_history"></div>

---

## Grammar statistics

Цель - обратить ваше внимание на пробелы в теории.

Здесь отображается накопленная статистика упражнений **Correct vs. Incorrect** по всем грамматическим темам.

Данные хранятся в текущем браузере. Чтобы перенести статистику на другое устройство или сохранить резервную копию, используй `Export JSON` и `Import JSON`.

<div id="grammar_statistics"></div>

 

<script>
const grammar_lesson_links = {
    a1_to_be: 'A1/to_be.html',
    a1_pronouns: 'A1/Pronouns_personal_demonstrative.html',
    a1_nouns: 'A1/Countable_singular_and_plural_nouns.html',
    a1_articles: 'A1/Articles_a_an_the.html',
    a1_present_simple: 'A1/Present_Simple.html',
    a1_past_simple: 'A1/Past_Simple.html',
    a1_future_simple: 'A1/Future_Simple.html',
    a1_present_continuous: 'A1/Present_Continuous.html',
    a1_gerund: 'A1/Gerund.html',
    a1_do_have: 'A1/to_do_to_have.html',
    a1_preposition_of: 'A1/Preposition_of.html',
    a1_possessive: 'A1/Possessive_forms_of_sentences.html',
    a1_modal_verbs: 'A1/Modal_verbs_can_must_should_will.html',
    a1_questions_general: 'A1/General_question.html',
    a1_questions_wh: 'A1/Wh_questions.html',
    a1_questions_subject_object: 'A1/Subject_and_object_questions.html',
    a1_questions_phrases: 'A1/Question_phrases.html',
    a1_there: 'A1/There_is,are.html',
    a1_quantifiers: 'A1/Quantifiers_much,many,a_lot_of,a_little,a_few,some,any.html',
    a1_adverbs_of_frequency: 'A1/Adverbs_of_frequency_always,usually,often,sometimes,never.html',
    a1_adverbs_of_manner: 'A1/Adverbs_of_manner.html',
    a1_it: 'A1/It_is_construction.html',
    a1_imperatives: 'A1/Imperatives.html',
    a1_adjectives: 'A1/Simple_adjectives.html',
    a1_conjunctions: 'A1/Basic_conjunctions.html',
    a1_phrasal_verbs: 'A1/Phrasal_Verbs.html'
};

document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.globalScriptReady;
        const statistics = new GrammarStatistics({
            container: document.getElementById('grammar_statistics'),
            lesson_links: grammar_lesson_links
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