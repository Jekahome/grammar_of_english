'use strict';

// Read-only analysis. No changes to stored data or local error labels.
class GrammarStatisticsAnalyzer {
    // Each recommendation uses explicit practice/category pairs, never a global
    // match on a category name. These are revision suggestions, not storage types.
    static #rules = [
        ['Using be', 'Повторите, когда в предложении необходим be и как выбирать его личную форму.', 'a1_to_be', {
            to_be: 'missing_be', present_simple: 'missing_be incorrect_be_agreement', past_simple: 'missing_be was_were_agreement present_be_in_past', present_continuous: 'missing_be missing_be_negative be_agreement', there: 'missing_be singular_agreement plural_agreement uncountable_agreement', it: 'missing_be be_agreement', adjectives: 'missing_be', frequency: 'missing_be', questions_general: 'missing_be be_agreement', questions_phrases: 'be_agreement', pronouns: 'demonstrative_be_agreement', future_simple: 'missing_be incorrect_be_form', modal_verbs: 'missing_be'
        }],
        ['Present Simple: verb agreement', 'Повторите форму смыслового глагола с he, she, it и остальными подлежащими.', 'a1_present_simple', {
            present_simple: 'missing_s unnecessary_s incorrect_es incorrect_ies incorrect_vowel_y incorrect_have incorrect_do incorrect_go', frequency: 'main_agreement', phrasal_verbs: 'verb_agreement', it: 'takes_agreement', questions_subject_object: 'subject_agreement', do_have: 'do_agreement have_agreement'
        }],
        ['Do / does / did + base verb', 'Повторите выбор do, does, did и начальную форму смыслового глагола после них.', 'a1_present_simple', {
            present_simple: 'incorrect_do_does incorrect_negative_auxiliary base_form_after_does missing_auxiliary', past_simple: 'base_form_after_did missing_did_negative present_auxiliary_in_past', frequency: 'auxiliary_base', questions_general: 'do_agreement base_after_do', questions_wh: 'do_agreement base_after_do', questions_subject_object: 'base_after_do', questions_phrases: 'do_agreement base_after_do', do_have: 'do_auxiliary_agreement do_base_after_auxiliary have_base_after_auxiliary missing_auxiliary'
        }],
        ['Modal verbs: base form', 'После модального глагола повторите начальную форму без to; не добавляй -s, -ed или -ing к ней.', 'a1_modal_verbs', {
            modal_verbs: 'modal_s verb_s modal_to modal_past modal_ing', to_be: 'modal_to', present_simple: 'incorrect_modal_form', future_simple: 'will_inflected_s will_to_infinitive will_past_form will_ing_without_be will_participle', frequency: 'modal_base', questions_general: 'modal_base', questions_wh: 'modal_base', questions_subject_object: 'modal_base', questions_phrases: 'modal_base', past_simple: 'base_form_after_could', imperatives: 'polite_request', do_have: 'base_after_modal'
        }],
        ['Questions without do with be or modals', 'Повторите вопросы с be и модальными глаголами: не добавляй do/does/did.', 'a1_questions_general', {
            present_simple: 'do_with_be do_with_modal', past_simple: 'did_with_be', modal_verbs: 'do_question', there: 'do_question', future_simple: 'do_with_will', questions_general: 'extra_do_be extra_do_modal', present_continuous: 'do_in_question'
        }],
        ['Question word order', 'Повторите порядок подлежащего, вспомогательного глагола и вопросительного слова.', 'a1_questions_wh', {
            questions_wh: 'wh_order', questions_subject_object: 'wh_order', questions_phrases: 'wh_order', present_continuous: 'question_word_order', future_simple: 'question_word_order', modal_verbs: 'question_order', there: 'question_order', it: 'question_order', frequency: 'question_order', past_simple: 'question_structure', possessive: 'whose_order', preposition_of: 'whose_order'
        }],
        ['Continuous: be + verb-ing', 'Повторите образование Present Continuous и форму смыслового глагола с -ing.', 'a1_present_continuous', {
            present_continuous: 'missing_ing inflected_verb_after_be ing_final_e ing_doubling ing_ie ing_y', questions_wh: 'continuous_ing', questions_general: 'continuous_aux continuous_ing', questions_subject_object: 'continuous_ing', frequency: 'continuous_form', phrasal_verbs: 'continuous_form', do_have: 'continuous_form'
        }],
        ['Infinitive with to', 'Повторите сочетания с инфинитивом, например want to, would like to и выражение цели.', 'a1_to_be', {
            to_be: 'missing_to infinitive_form adjective_infinitive purpose_form', modal_verbs: 'would_like_to would_like_form', questions_phrases: 'would_like_to', it: 'adjective_infinitive takes_infinitive', quantifiers: 'indefinite_infinitive', conjunctions: 'purpose'
        }],
        ['Have to', 'Повторите have/has to, обязательное to и форму глагола после этой конструкции.', 'a1_do_have', {
            do_have: 'have_to_missing_to have_to_base_form have_to_auxiliary have_to_agreement', modal_verbs: 'have_to_form have_to_aux have_to_missing_to', there: 'have_to', frequency: 'have_to', questions_general: 'have_to', questions_phrases: 'have_to', questions_subject_object: 'base_after_have_to'
        }],
        ['Have got', 'Повторите согласование и порядок слов в have got / has got.', 'a1_do_have', {
            do_have: 'have_got_agreement have_got_mixed_structure have_got_structure', present_simple: 'incorrect_have_got', frequency: 'have_got', questions_general: 'have_got', questions_wh: 'have_got', questions_phrases: 'have_got'
        }],
        ['Object pronouns', 'Повторите формы me, him, her, us, them после глаголов и предлогов.', 'a1_pronouns', {
            pronouns: 'subject_as_direct_object subject_as_indirect_object subject_after_preposition', possessive: 'subject_as_object', preposition_of: 'object_after_of', quantifiers: 'group_pronoun', it: 'takes_object for_object', imperatives: 'object_form'
        }],
        ['Countability and quantity', 'Повторите исчисляемые и неисчисляемые существительные и выбор many/much, few/little.', 'a1_nouns', {
            articles: 'uncountable_article', nouns: 'uncountable_plural uncountable_article uncountable_agreement countability_quantifier countability_context', quantifiers: 'many_much few_little too_quantity all_uncountable', questions_phrases: 'many_much', there: 'uncountable_agreement quantity_questions', preposition_of: 'unit_mass'
        }],
        ['Articles with nouns', 'Повторите, когда исчисляемому существительному в единственном числе нужен артикль или другой определитель и почему a/an не употребляется с множественным числом и неисчисляемыми существительными.', 'a1_articles', {
            articles: 'missing_article plural_article uncountable_article', nouns: 'missing_determiner uncountable_article', there: 'article'
        }],
        ['Articles and other determiners', 'Повторите, почему нельзя добавлять артикль к my, your, this, some или притяжательной форме с апострофом.', 'a1_articles', {
            articles: 'other_determiners', possessive: 'extra_determiner', preposition_of: 'extra_determiner'
        }],
        ['Plural nouns and quantities', 'Повторите множественное число после чисел и количественных выражений.', 'a1_nouns', {
            nouns: 'missing_plural plural_es plural_y plural_o plural_f irregular_plural unchanged_plural unit_number', quantifiers: 'few_plural', questions_phrases: 'many_plural which_of_plural', preposition_of: 'group_plural unit_plural unit_pair', adjectives: 'one_of_plural', frequency: 'times_number'
        }],
        ['Short answers', 'Повторите краткие ответы с тем же вспомогательным или модальным глаголом, который использован в вопросе.', 'a1_questions_general', {
            present_simple: 'incorrect_short_answer', past_simple: 'incorrect_short_answer', future_simple: 'short_answer', present_continuous: 'short_answer', modal_verbs: 'short_answer', questions_general: 'short_answer short_polarity', questions_subject_object: 'short_answer', do_have: 'short_answer', there: 'short_answers'
        }],
        ['Negative expressions', 'Повторите отрицательные слова never, hardly ever, nothing и стандартные конструкции без двойного отрицания.', 'a1_adverbs_of_frequency', {
            present_simple: 'double_negative', frequency: 'double_negative', quantifiers: 'double_negative', do_have: 'double_negative', imperatives: 'double_negative'
        }],
        ['Adjective or adverb', 'Повторите различие прилагательных и наречий, включая good/well и прилагательные после глаголов-связок.', 'a1_adverbs_of_manner', {
            manner: 'adjective_instead_of_adverb adverb_instead_of_adjective good_well incorrect_adverb_form linking_verb', adjectives: 'linking_adjective'
        }],
        ['Adverb position', 'Повторите положение наречий частоты и образа действия; не разделяй глагол и короткое прямое дополнение.', 'a1_adverbs_of_frequency', {
            present_simple: 'frequency_word_order', frequency: 'adverb_between_verb_object', manner: 'adverb_between_verb_object', future_simple: 'adverb_word_order'
        }],
        ['Enough', 'Повторите enough перед существительным и после прилагательного или наречия.', 'a1_quantifiers', {
            quantifiers: 'enough_order', adjectives: 'enough_order', manner: 'enough_position'
        }],
        ['Separable phrasal verbs', 'Повторите положение личного местоимения между глаголом и частицей.', 'a1_phrasal_verbs', {
            phrasal_verbs: 'separable_pronoun', imperatives: 'phrasal_pronoun'
        }],
        ['There is / it is', 'Повторите различие между сообщением о наличии чего-либо и безличным it.', 'a1_there', {
            there: 'it_vs_there', pronouns: 'missing_dummy_it', it: 'it_vs_there missing_it'
        }]
    ];
    static #articleAdvice = {
        missing_article: 'Повторите употребление артикля или другого определителя перед исчисляемым существительным в единственном числе: I need a pen; she is a teacher.',
        a_an: 'Выбирай a или an по первому звуку следующего слова: an hour, a university, an old book.',
        plural_article: 'Не употребляй a/an с существительными во множественном числе: a book — books.',
        uncountable_article: 'Повторите неисчисляемые существительные: advice, information, furniture, homework употребляются без a/an.',
        definite_article: 'Повторите the при повторном упоминании, с однозначно известными предметами, порядковыми числительными и превосходной степенью в изученных конструкциях.',
        zero_article: 'Повторите выражения без артикля: at home, at work, at midnight, go home, play tennis, speak English.',
        other_determiners: 'Не добавляй артикль к my, this, some или притяжательной форме: my bag, this book, some water, Anna’s phone.'
    };
    static #aliases = {frequency:'adverbs_of_frequency', manner:'adverbs_of_manner'};

    static analyze(data, {minAttempts = 8, minMistakes = 3, minErrorRate = .25, limit = 6} = {}) {
        const rows = Object.entries(data.practices).flatMap(([id, p]) =>
            Object.entries(p.errors).map(([type, r]) => ({...r, id, type, title:p.title})));
        const eligible = r => r.attempts >= minAttempts && r.mistakes >= minMistakes && r.mistakes / r.attempts >= minErrorRate;
        const sum = rs => {
            const out = {attempts:0, mistakes:0, detectionMistakes:0, correctionMistakes:0, help:0};
            for (const r of rs) for (const k of Object.keys(out)) out[k] += r[k];
            return {...out, accuracy:out.attempts ? Math.round(100*(1-out.mistakes/out.attempts)) : null};
        };
        const weak = rows.filter(eligible);
        const grouped = [];
        for (const [title, advice, lesson, mapping] of this.#rules) {
            const matched = rows.filter(r => Object.entries(mapping).some(([p, types]) =>
                r.id === 'a1_'+(this.#aliases[p] || p) && types.split(' ').includes(r.type)));
            // Cross-topic evidence requires independently observed errors in at least two topics.
            const evidence = matched.filter(r => r.attempts >= 3 && r.mistakes >= 2 && r.mistakes/r.attempts >= minErrorRate);
            if (new Set(evidence.map(r=>r.id)).size < 2 || !eligible(sum(matched))) continue;
            grouped.push({title, advice, lesson, rows:matched.filter(r=>r.attempts || r.help), stats:sum(matched), crossTopic:true, evidence});
        }
        // Rank by error rate with a sample-size penalty; no probability claims.
        const score = r => r.stats.mistakes / (r.stats.attempts + minAttempts);
        grouped.sort((a,b)=>score(b)-score(a));
        const used = new Set();
        const recommendations = [];
        const key = r => r.id+'::'+r.type;
        for (const r of grouped) {
            if (r.evidence.every(x=>used.has(key(x)))) continue;
            recommendations.push(r);
            r.rows.forEach(x=>used.add(key(x)));
        }
        // Every existing or future category is supported even without a cross-topic rule.
        for (const r of weak) if (!used.has(key(r))) recommendations.push({
            title:r.title+' — '+r.label, advice:(r.id === 'a1_articles' && Object.hasOwn(this.#articleAdvice, r.type) ? this.#articleAdvice[r.type] : 'Повторите это правило в указанном уроке и снова выполните Correct vs. Incorrect.'), lesson:r.id, rows:[r], stats:sum([r]), crossTopic:false
        });
        recommendations.sort((a,b)=>score(b)-score(a));
        const insufficient = rows.filter(r=>r.attempts < minAttempts && (r.attempts || r.help));
        return {recommendations:recommendations.slice(0,limit), totalRecommendations:recommendations.length, insufficient, stats:sum(rows), minAttempts, minMistakes, minErrorRate};
    }
}