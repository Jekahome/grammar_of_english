'use strict';

class GrammarStatistics {
    #container;
    #links;
    #content;
    #status;
    #input;
    #buttons = [];
    #busy = false;
    static #counters = ['attempts', 'mistakes', 'detectionMistakes', 'correctionMistakes', 'help'];

    constructor({container, lesson_links = {}}) {
        if (!container) throw new Error('GrammarStatistics: container is required');
        this.#container = container;
        this.#links = lesson_links;
        this.#build();
        this.refresh();
    }

    static summarize(rows) {
        const result = Object.fromEntries(this.#counters.map(key => [key, 0]));
        for (const row of rows) {
            for (const key of this.#counters) result[key] += row[key];
        }
        result.accuracy = result.attempts === 0 ? null :
            Math.round(100 * (result.attempts - result.mistakes) / result.attempts);
        return result;
    }

    #element(tag, text = null, className = '') {
        const el = document.createElement(tag);
        if (text !== null) el.textContent = text;
        if (className) el.className = className;
        return el;
    }

    #button(text, callback) {
        const button = this.#element('button', text);
        button.type = 'button';
        button.addEventListener('click', callback);
        this.#buttons.push(button);
        return button;
    }

    #message(text, error = false) {
        this.#status.textContent = text;
        this.#status.classList.toggle('gs-error', error);
    }

    #build() {
        this.#container.classList.add('grammar-statistics');
        const toolbar = this.#element('div', null, 'gs-toolbar');
        this.#input = this.#element('input');
        this.#input.type = 'file';
        this.#input.accept = '.json,application/json';
        this.#input.hidden = true;
        this.#input.addEventListener('change', async () => {
            const file = this.#input.files[0];
            this.#input.value = '';
            if (!file || this.#busy) return;
            if (!confirm('Replace the saved data included in this backup? A full backup replaces statistics, course progress and daily activity. An old statistics-only file replaces statistics only.')) return;
            this.#busy = true;
            this.#buttons.forEach(button => button.disabled = true);
            try {
                const result = await UserDataBackup.importJSON(file);
                this.refresh();
                this.#message(result.legacy ? 'Statistics imported. Course progress and activity unchanged.' : 'Backup imported.');
            } catch (error) {
                this.#message('Import failed: ' + error.message, true);
            } finally {
                this.#busy = false;
                this.#buttons.forEach(button => button.disabled = false);
            }
        });
        toolbar.append(
            this.#button('Export JSON', () => {
                try { UserDataBackup.exportJSON(); this.#message('Export requested.'); }
                catch (error) { this.#message('Export failed: ' + error.message, true); }
            }),
            this.#button('Import JSON', () => this.#input.click()),
            this.#button('Reset statistics', () => {
                if (!confirm('Delete all saved Correct vs. Incorrect statistics? Course progress and daily activity will be preserved.')) return;
                try { GrammarStatisticsStorage.reset(); this.refresh(); this.#message('Statistics reset.'); }
                catch (error) { this.#message('Reset failed: ' + error.message, true); }
            }),
            this.#button('Refresh', () => this.refresh()),
            this.#input
        );
        this.#status = this.#element('p', '', 'gs-status');
        this.#status.setAttribute('role', 'status');
        this.#content = this.#element('div');
        this.#container.replaceChildren(toolbar, this.#status, this.#content);
    }

    #accuracy(value) {
        return value === null ? '—' : value + '%';
    }

    #number(value) {
        return value.toLocaleString('en-US');
    }

    #metric(label, value) {
        const box = this.#element('div', null, 'gs-metric');
        box.append(this.#element('span', label), this.#element('strong', value));
        return box;
    }

    #summary(stats) {
        const grid = this.#element('div', null, 'gs-grid');
        for (const [label, value] of [
            ['Overall accuracy', this.#accuracy(stats.accuracy)],
            ['Attempts', this.#number(stats.attempts)],
            ['Mistakes', this.#number(stats.mistakes)]
        ]) grid.append(this.#metric(label, value));
        return grid;
    }

    #table(rows) {
        const wrap = this.#element('div', null, 'gs-table-wrap');
        const table = this.#element('table', null, 'gs-table');
        const head = table.createTHead().insertRow();
        for (const label of ['Error category', 'Attempts', 'Mistakes', 'Accuracy']) {
            const th = this.#element('th', label);
            th.scope = 'col';
            head.append(th);
        }
        const body = table.createTBody();
        for (const [type, row] of rows) {
            const tr = body.insertRow();
            const label = this.#element('th', row.label);
            label.scope = 'row';
            label.title = type;
            tr.append(label);
            for (const key of ['attempts', 'mistakes']) tr.insertCell().textContent = this.#number(row[key]);
            tr.insertCell().textContent = this.#accuracy(GrammarStatistics.summarize([row]).accuracy);
        }
        wrap.append(table);
        return wrap;
    }

    #practice(id, practice) {
        const rows = Object.entries(practice.errors);
        const stats = GrammarStatistics.summarize(rows.map(([, row]) => row));
        const details = this.#element('details', null, 'gs-practice');
        const summary = this.#element('summary');
        summary.append(this.#element('strong', practice.title), this.#element('span',
            `${this.#accuracy(stats.accuracy)} · ${this.#number(stats.attempts)} attempts · ${this.#number(stats.mistakes)} mistakes`, 'gs-topic-summary'));
        details.append(summary);
        if (stats.accuracy !== null) {
            const bar = this.#element('progress', null, 'gs-progress');
            bar.max = 100;
            bar.value = stats.accuracy;
            bar.setAttribute('aria-label', practice.title + ' accuracy');
            details.append(bar);
        }
        const href = Object.hasOwn(this.#links, id) ? this.#links[id] : null;
        // Links are supplied by the page configuration, never by imported JSON.
        if (href) {
            const link = this.#element('a', 'Open grammar lesson');
            link.href = href;
            details.append(link);
        }
        rows.sort((a, b) => b[1].mistakes - a[1].mistakes || b[1].attempts - a[1].attempts || a[0].localeCompare(b[0]));
        details.append(this.#table(rows));
        return details;
    }

    #recommendations(data) {
        const section = this.#element('section', null, 'gs-recommendations');
        section.append(this.#element('h2', 'Recommended Grammar Revision'));
        if (typeof GrammarStatisticsAnalyzer === 'undefined') {
            section.append(this.#element('p', 'Grammar analysis is unavailable: analyzer script not loaded.', 'gs-note'));
            return section;
        }
        const result = GrammarStatisticsAnalyzer.analyze(data);
        section.append(this.#element('p', `Рекомендации основаны на самостоятельных попытках: от ${result.minAttempts} попыток, ${result.minMistakes} ошибок и ${Math.round(result.minErrorRate*100)}% ошибок. Для межтематического анализа дополнительно нужны ошибки минимум в двух темах.`, 'gs-note'));
        if (!result.recommendations.length) section.append(this.#element('p', result.stats.attempts ? 'Пока нет достаточно подтверждённых слабых мест по этим критериям. Это не означает, что вся грамматика освоена.' : 'Выполни несколько упражнений Correct vs. Incorrect для начала анализа.'));
        for (const item of result.recommendations) {
            const card = this.#element('div', null, 'gs-revision');
            card.append(this.#element('h3', item.title), this.#element('p', item.advice));
            const s = item.stats;
            card.append(this.#element('p', `${this.#accuracy(s.accuracy)} accuracy · ${s.mistakes} / ${s.attempts} mistakes`, 'gs-note'));
            if (s.detectionMistakes > s.correctionMistakes) card.append(this.#element('p', 'Чаще возникают ошибки определения правильности. Тренируйте распознавание грамматически правильной формы.', 'gs-note'));
            else if (s.correctionMistakes > s.detectionMistakes) card.append(this.#element('p', 'Чаще возникают ошибки при исправлении. Тренируйте самостоятельное построение правильной формы.', 'gs-note'));
            const links = this.#element('div', null, 'gs-revision-links');
            for (const id of new Set([item.lesson, ...item.rows.map(r => r.id)])) {
                if (!Object.hasOwn(this.#links, id)) continue;
                const link = this.#element('a', data.practices[id]?.title || id.replace(/^a1_/, '').replaceAll('_', ' '));
                link.href = this.#links[id]; links.append(link);
            }
            card.append(links);
            const details = this.#element('details');
            details.append(this.#element('summary', 'Evidence by grammar and error category'));
            details.append(this.#table(item.rows.map(r => [r.id + ' / ' + r.type, {...r, label:r.title + ' — ' + r.label}])));
            card.append(details); section.append(card);
        }
        if (result.totalRecommendations > result.recommendations.length) section.append(this.#element('p', `Showing ${result.recommendations.length} of ${result.totalRecommendations} recommendations. Full category statistics are below.`, 'gs-note'));
        if (result.insufficient.length) {
            const details = this.#element('details', null, 'gs-practice');
            details.append(this.#element('summary', `Not enough individual attempts (${result.insufficient.length} categories)`));
            details.append(this.#element('p', 'По этим отдельным категориям пока недостаточно самостоятельных попыток. Подсказки не считаются попытками. Некоторые категории могут учитываться в межтематической рекомендации.', 'gs-note'));
            details.append(this.#table(result.insufficient.map(r => [r.id + ' / ' + r.type, {...r, label:r.title + ' — ' + r.label}])));
            section.append(details);
        }
        return section;
    }

    refresh() {
        this.#message('');
        try {
            const data = GrammarStatisticsStorage.getAll();
            const practices = Object.entries(data.practices).filter(([, p]) =>
                Object.values(p.errors).some(row => GrammarStatistics.#counters.some(key => row[key] > 0)));
            practices.sort((a, b) => a[1].title.localeCompare(b[1].title));
            const stats = GrammarStatistics.summarize(practices.flatMap(([, p]) => Object.values(p.errors)));
            const updated = data.updated_at ? new Date(data.updated_at).toLocaleString() : '—';
            const content = [this.#summary(stats), this.#element('p', 'Last activity: ' + updated, 'gs-note')];
            if (!practices.length) content.push(this.#element('p', 'No saved statistics yet. Complete a Correct vs. Incorrect exercise on a page with statistics enabled.'));
            else {
                content.push(this.#recommendations(data));
                content.push(this.#element('h2', 'Statistics by grammar'));
                for (const [id, practice] of practices) content.push(this.#practice(id, practice));
            }
            this.#content.replaceChildren(...content);
        } catch (error) {
            this.#content.replaceChildren();
            this.#message('Cannot read statistics: ' + error.message, true);
        }
    }
}