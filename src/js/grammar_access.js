'use strict';

// Course progress is independent of DailyActivity and GrammarStatisticsStorage.
class GrammarAccess {
    static storageKey = 'grammar_of_english.grammar_access.v1';
    // Order follows My_Statistics.md. Add future lessons here, in course order.
    static lessons = Object.freeze([
        ['a1_to_be', 'A1/to_be.html', 'Verb To Be and Basic Infinitive'],
        ['a1_pronouns', 'A1/Pronouns_personal_demonstrative.html', 'Personal and demonstrative pronouns'],
        ['a1_nouns', 'A1/Countable_singular_and_plural_nouns.html', 'Countable and uncountable nouns'],
        ['a1_articles', 'A1/Articles_a_an_the.html', 'Articles'],
        ['a1_present_simple', 'A1/Present_Simple.html', 'Present Simple'],
        ['a1_past_simple', 'A1/Past_Simple.html', 'Past Simple'],
        ['a1_future_simple', 'A1/Future_Simple.html', 'Future Simple'],
        ['a1_present_continuous', 'A1/Present_Continuous.html', 'Present Continuous'],
        ['a1_gerund', 'A1/Gerund.html', 'Gerund'],
        ['a1_do_have', 'A1/to_do_to_have.html', 'Do and Have'],
        ['a1_preposition_of', 'A1/Preposition_of.html', 'Preposition Of (Units of quantity)'],
        ['a1_possessive', 'A1/Possessive_forms_of_sentences.html', 'Possessive forms'],
        ['a1_modal_verbs', 'A1/Modal_verbs_can_must_should_will.html', 'Modal verbs'],
        ['a1_questions_general', 'A1/General_question.html', 'General questions'],
        ['a1_questions_wh', 'A1/Wh_questions.html', 'Wh-questions'],
        ['a1_questions_subject_object', 'A1/Subject_and_object_questions.html', 'Subject and object questions'],
        ['a1_questions_phrases', 'A1/Question_phrases.html', 'Question phrases'],
        ['a1_there', 'A1/There_is,are.html', 'There is / There are'],
        ['a1_quantifiers', 'A1/Quantifiers_much,many,a_lot_of,a_little,a_few,some,any.html', 'Quantifiers'],
        ['a1_adverbs_of_frequency', 'A1/Adverbs_of_frequency_always,usually,often,sometimes,never.html', 'Adverbs of frequency'],
        ['a1_adverbs_of_manner', 'A1/Adverbs_of_manner.html', 'Adverbs of manner'],
        ['a1_it', 'A1/It_is_construction.html', 'Impersonal sentences with It'],
        ['a1_imperatives', 'A1/Imperatives.html', 'Imperatives'],
        ['a1_adjectives', 'A1/Simple_adjectives.html', 'Adjectives'],
        ['a1_conjunctions', 'A1/Basic_conjunctions.html', 'Basic conjunctions'],
        ['a1_phrasal_verbs', 'A1/Phrasal_Verbs.html', 'Phrasal verbs']
    ].map(([id, path, title]) => Object.freeze({id, path, title})));
    // Existing statistics IDs are not renamed. The page URL is authoritative.
    static aliases = Object.freeze({
        a1_yes_no_questions: 'a1_questions_general',
        'a1_wh-questions': 'a1_questions_wh',
        a1_subject_and_object_questions: 'a1_questions_subject_object',
        a1_question_phrases_and_everyday_communication: 'a1_questions_phrases'
    });
    static #listeners = new Set();
    static #started = false;
    static #lockedMain = null;
    static #notice = null;
    static #sidebarQueued = false;
    static #observer = null;
    static #sidebarSelector = '#sidebar, #mdbook-sidebar, .sidebar, .sidebar-scrollbox, #sidebar-scrollbox, #mdbook-sidebar-scrollbox';

    static #read() {
        const raw = localStorage.getItem(this.storageKey);
        if (!raw) return {version: 1, lessons: {}};
        const data = JSON.parse(raw);
        if (!data || data.version !== 1 || !data.lessons || typeof data.lessons !== 'object' || Array.isArray(data.lessons)) {
            throw new Error('Invalid grammar course progress');
        }
        return data;
    }

    static #safeRead() {
        try { return this.#read(); }
        catch (error) { console.error('Cannot read grammar course progress:', error); return {version: 1, lessons: {}}; }
    }

    static #entry(data, id) {
        const row = Object.hasOwn(data.lessons, id) ? data.lessons[id] : null;
        const keys = Array.isArray(row?.keys) ? [...new Set(row.keys.filter(key => typeof key === 'string'))] : [];
        const total = Number.isSafeInteger(row?.total) && row.total > 0 ? row.total : 0;
        return {keys, total, completedAt: typeof row?.completedAt === 'string' && row.completedAt ? row.completedAt : null};
    }

    static lessonForURL(value = location.href) {
        try {
            const url = new URL(value, location.href);
            if (url.origin !== location.origin) return null;
            const path = decodeURIComponent(url.pathname);
            return this.lessons.find(lesson => path.endsWith('/' + lesson.path)) || null;
        } catch { return null; }
    }

    static resolvePractice(practiceId) {
        const current = this.lessonForURL();
        if (current) return current.id;
        const id = Object.hasOwn(this.aliases, practiceId) ? this.aliases[practiceId] : practiceId;
        return this.lessons.some(lesson => lesson.id === id) ? id : null;
    }

    static #isCompleted(data, id) {
        const row = Object.hasOwn(data.lessons, id) ? data.lessons[id] : null;
        return typeof row?.completedAt === 'string' && Boolean(row.completedAt);
    }

    static #canOpen(data, id) {
        const index = this.lessons.findIndex(lesson => lesson.id === id);
        if (index < 0 || this.#isCompleted(data, id)) return true;
        return this.lessons.slice(0, index).every(lesson => this.#isCompleted(data, lesson.id));
    }

    static canOpen(id) { return this.#canOpen(this.#safeRead(), id); }
    static canOpenCurrentPage() {
        const lesson = this.lessonForURL();
        return !lesson || this.canOpen(lesson.id);
    }

    static getProgress() {
        const data = this.#safeRead();
        return this.lessons.map(lesson => {
            const row = this.#entry(data, lesson.id);
            const completed = Math.min(row.keys.length, row.total);
            return {...lesson, completed, total: row.total, completedAt: row.completedAt,
                percent: row.total ? Math.floor(completed / row.total * 100) : 0,
                status: row.completedAt ? 'completed' : this.#canOpen(data, lesson.id) ? 'available' : 'locked'};
        });
    }

    // Stable keys are independent of array order. An ordinal distinguishes exact duplicates.
    static exerciseKeys(items) {
        const duplicates = new Map();
        return items.map(item => {
            const base = JSON.stringify([item.valid, item.sentence.trim(), item.correct.trim(), item.type]);
            const ordinal = duplicates.get(base) || 0;
            duplicates.set(base, ordinal + 1);
            return JSON.stringify([base, ordinal]);
        });
    }

    // Called at initialization and after Check. Merge another tab's saved successes.
    static saveProgress(
        id,
        allKeys,
        successfulKeys = [],
        target = allKeys.length
    ) {
        if (!this.lessons.some(lesson => lesson.id === id)) {
            return [];
        }

        if (
            !Array.isArray(allKeys) ||
            !allKeys.length ||
            new Set(allKeys).size !== allKeys.length
        ) {
            throw new Error('Invalid exercise identifiers');
        }

        if (
            !Number.isSafeInteger(target) ||
            target < 1 ||
            target > allKeys.length
        ) {
            throw new Error('Invalid exercise target');
        }

        const data = this.#read();

        if (!this.#canOpen(data, id)) {
            throw new Error('This grammar lesson is locked');
        }

        const previous = this.#entry(data, id);
        const allowed = new Set(allKeys);

        const keys = [
            ...new Set([
                ...previous.keys,
                ...successfulKeys
            ])
        ]
            .filter(key => allowed.has(key))
            .slice(0, target);

        const completedAt = previous.completedAt ||
            (keys.length >= target
                ? new Date().toISOString()
                : null);

        const row = {
            keys,
            total: target,
            completedAt
        };

        if (
            JSON.stringify(previous) !== JSON.stringify(row) ||
            !Object.hasOwn(data.lessons, id)
        ) {
            data.lessons[id] = row;

            localStorage.setItem(
                this.storageKey,
                JSON.stringify(data)
            );

            this.#notify();
        }

        return keys;
    }

    static lessonLinks() {
        const links = Object.fromEntries(this.lessons.map(lesson => [lesson.id, lesson.path]));
        for (const [alias, id] of Object.entries(this.aliases)) links[alias] = links[id];
        return links;
    }

    static href(lesson) {
        // mdBook can be hosted at /, a repository subpath or a local server.
        const current = this.lessonForURL();
        if (current) return new URL('../' + lesson.path, location.href).href;
        if (typeof window.path_to_root === 'string') return new URL(window.path_to_root + lesson.path, location.href).href;
        const anchor = [...document.querySelectorAll('a[href]')].find(a => this.lessonForURL(a.href)?.id === lesson.id);
        return anchor ? anchor.href : new URL(lesson.path, location.href).href;
    }

    static subscribe(callback) {
        this.#listeners.add(callback);
        return () => this.#listeners.delete(callback);
    }

    static #notify() {
        // Saving progress should not fail because a UI observer throws.
        for (const callback of this.#listeners) {
            try { callback(); } catch (error) { console.error(error); }
        }
    }

    static #make(tag, text, className) {
        const element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        if (className) element.className = className;
        return element;
    }

    static #progressBar(completed, total) {
        const bar = this.#make('progress', undefined, 'ga-progress');
        bar.max = total || 1;
        bar.value = completed;
        bar.setAttribute('aria-label', 'Completed sentence variants');
        return bar;
    }

    static refreshSidebar() {
        const statuses = new Map(this.getProgress().map(lesson => [lesson.id, lesson.status]));
        const links = document.querySelectorAll(this.#sidebarSelector.split(',').map(selector => selector.trim() + ' a[href]').join(', '));
        for (const link of links) {
            const lesson = this.lessonForURL(link.href);
            if (!lesson) continue;
            const status = statuses.get(lesson.id);
            link.dataset.gaStatus = status;
            link.setAttribute('aria-label', `${link.textContent.trim()} — ${status}`);
        }
    }

    static guardCurrentPage() {
        const lesson = this.lessonForURL();
        if (!lesson) return true;
        const main = document.querySelector('main') || document.getElementById('content');
        const allowed = this.canOpen(lesson.id);
        if (!main) return allowed;
        if (allowed) {
            // A different tab may unlock a page whose exercises were not initialized.
            if (this.#lockedMain) {
                if (this.#notice) {
                    const button = this.#make('button', 'Lesson unlocked — reload to start', 'ga-link');
                    button.type = 'button';
                    button.addEventListener('click', () => location.reload());
                    this.#notice.replaceChildren(this.#make('h1', lesson.title), button);
                }
            }
            return true;
        }
        main.classList.add('ga-locked-main');
        main.hidden = true;
        main.inert = true;
        this.#lockedMain = main;
        if (!this.#notice) {
            this.#notice = this.#make('section', undefined, 'ga-lock-panel');
            this.#notice.setAttribute('aria-label', 'Locked grammar lesson');
            main.before(this.#notice);
        }
        const all = this.getProgress();
        const previous = all.slice(0, this.lessons.indexOf(lesson)).find(row => row.status !== 'completed');
        const heading = this.#make('h1', lesson.title);
        const message = this.#make('h2', '🔒 This lesson is locked');
        const description = this.#make('p', previous ? `Complete Correct vs. Incorrect in ${previous.title} to unlock the course in order.` : 'Complete the previous grammar lessons.');
        this.#notice.replaceChildren(heading, message, description);
        if (previous) {
            if (previous.total) this.#notice.append(this.#progressBar(previous.completed, previous.total), this.#make('p', `${previous.completed} / ${previous.total} sentence variants`));
            const link = this.#make('a', `Continue learning: ${previous.title}`, 'ga-link');
            link.href = this.href(previous);
            this.#notice.append(link);
        }
        return false;
    }

    static renderCourse(container) {
        if (!container) return;
        const progress = this.getProgress();
        const done = progress.filter(lesson => lesson.status === 'completed').length;
        const summary = this.#make('div', undefined, 'ga-course-summary');
        summary.append(this.#make('strong', `${done} / ${progress.length} grammar lessons completed`), this.#progressBar(done, progress.length));
        const list = this.#make('ol', undefined, 'ga-course-list');
        for (const lesson of progress) {
            const item = this.#make('li', undefined, 'ga-course-row');
            item.dataset.gaStatus = lesson.status;
            const link = this.#make('a', lesson.title);
            link.href = this.href(lesson);
            const status = this.#make('span', lesson.status === 'completed' ? 'Completed' : lesson.status === 'available' ? 'Available' : 'Locked', 'ga-status');
            const header = this.#make('div', undefined, 'ga-course-row-title');
            header.append(link, status);
            item.append(header);
            if (lesson.total) {
                const details = this.#make('div', undefined, 'ga-course-details');
                details.append(this.#progressBar(lesson.completed, lesson.total), this.#make('span', `${lesson.completed}/${lesson.total}`));
                item.append(details);
            }
            list.append(item);
        }
        container.replaceChildren(summary, list);
    }

    static refresh() {
        this.guardCurrentPage();
        this.refreshSidebar();
        this.renderCourse(document.getElementById('grammar_course_progress'));
    }

    static init() {
        if (this.#started) return;
        this.#started = true;
        this.subscribe(() => this.refresh());
        window.addEventListener('storage', event => {
            if (event.key === this.storageKey || event.key === null) this.refresh();
        });
        window.addEventListener('pageshow', () => this.refresh());
        this.refresh();
        // mdBook may insert the table of contents asynchronously.
        if (document.body && typeof MutationObserver !== 'undefined') {
            this.#observer = new MutationObserver(records => {
                const sidebarChanged = records.some(record =>
                    record.target.closest?.(this.#sidebarSelector) ||
                    [...record.addedNodes].some(node => node.matches?.(this.#sidebarSelector) || node.querySelector?.(this.#sidebarSelector)));
                if (!sidebarChanged || this.#sidebarQueued) return;
                this.#sidebarQueued = true;
                requestAnimationFrame(() => { this.#sidebarQueued = false; this.refreshSidebar(); });
            });
            this.#observer.observe(document.body, {childList: true, subtree: true});
        }
    }
}

// Also usable when loaded after DOMContentLoaded by the site's global loader.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => GrammarAccess.init(), {once: true});
} else {
    GrammarAccess.init();
}