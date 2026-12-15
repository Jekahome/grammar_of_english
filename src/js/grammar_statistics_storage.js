'use strict';

class GrammarStatisticsStorage {
    static #key = 'grammar_of_english.correct_incorrect.v1';
    static #counters = ['attempts', 'mistakes', 'detectionMistakes', 'correctionMistakes', 'help'];

    static #empty() {
        return {version: 1, updated_at: null, practices: {}};
    }

    static #object(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    static #id(value) {
        return typeof value === 'string' && /^[a-zA-Z0-9_-]+$/.test(value) &&
            !['__proto__', 'constructor', 'prototype'].includes(value);
    }

    static #text(value) {
        return typeof value === 'string' && value.trim().length > 0;
    }

    static #validateCounters(row) {
        if (!this.#object(row) || !this.#counters.every(key =>
            Object.hasOwn(row, key) && Number.isSafeInteger(row[key]) && row[key] >= 0)) {
            throw new Error('Invalid statistics counters');
        }
        if (row.mistakes > row.attempts || row.detectionMistakes > row.mistakes ||
            row.correctionMistakes > row.mistakes ||
            row.mistakes - row.detectionMistakes > row.correctionMistakes) {
            throw new Error('Inconsistent statistics counters');
        }
    }

    static #validate(data) {
        if (!this.#object(data) || data.version !== 1 || !this.#object(data.practices) ||
            !(data.updated_at === null || (typeof data.updated_at === 'string' &&
                Number.isFinite(Date.parse(data.updated_at))))) {
            throw new Error('Invalid statistics file or unsupported version');
        }
        // Rebuild using only supported fields. Never trust arbitrary imported keys.
        const clean = {version: 1, updated_at: data.updated_at, practices: {}};
        for (const [id, practice] of Object.entries(data.practices)) {
            if (!this.#id(id) || !this.#object(practice) || !this.#text(practice.title) ||
                !this.#object(practice.errors)) throw new Error('Invalid practice: ' + id);
            const errors = {};
            for (const [type, row] of Object.entries(practice.errors)) {
                if (!this.#id(type) || !this.#object(row) || !this.#text(row.label)) {
                    throw new Error('Invalid error category: ' + type);
                }
                this.#validateCounters(row);
                errors[type] = {label: row.label};
                for (const key of this.#counters) errors[type][key] = row[key];
            }
            clean.practices[id] = {title: practice.title, errors};
        }
        return clean;
    }

    static getAll() {
        const raw = localStorage.getItem(this.#key);
        return raw === null ? this.#empty() : this.#validate(JSON.parse(raw));
    }

    static getPractice(practice_id) {
        if (!this.#id(practice_id)) throw new Error('Invalid practice_id');
        const {practices} = this.getAll();
        return Object.hasOwn(practices, practice_id) ? practices[practice_id] : null;
    }

    // statistics: array of DELTAS, not cumulative session totals.
    // Each row: {type, label, attempts, mistakes, detectionMistakes, correctionMistakes, help}
    static update(practice_id, practice_title, statistics) {
        if (!this.#id(practice_id) || !this.#text(practice_title) || !Array.isArray(statistics)) {
            throw new Error('Invalid practice statistics');
        }
        for (const row of statistics) {
            if (!this.#object(row) || !this.#id(row.type) || !this.#text(row.label)) {
                throw new Error('Invalid error category');
            }
            this.#validateCounters(row);
        }
        const active = statistics.filter(row => this.#counters.some(key => row[key] > 0));
        if (!active.length) return;
        const data = this.getAll();
        if (!Object.hasOwn(data.practices, practice_id)) {
            data.practices[practice_id] = {title: practice_title, errors: {}};
        }
        const practice = data.practices[practice_id];
        practice.title = practice_title;
        for (const row of active) {
            const entry = Object.hasOwn(practice.errors, row.type)
                ? practice.errors[row.type] : {label: row.label, attempts: 0, mistakes: 0,
                    detectionMistakes: 0, correctionMistakes: 0, help: 0};
            entry.label = row.label;
            for (const key of this.#counters) entry[key] += row[key];
            this.#validateCounters(entry);
            practice.errors[row.type] = entry;
        }
        data.updated_at = new Date().toISOString();
        localStorage.setItem(this.#key, JSON.stringify(data));
    }

    static exportJSON() {
        const json = JSON.stringify(this.getAll(), null, 2);
        const url = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'grammar-statistics.json';
        document.body.append(link);
        try { link.click(); }
        finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    }

    // Validate before writing. Caller must obtain confirmation before replacing data.
    static async importJSON(file) {
        const raw = typeof file === 'string' ? file : await file.text();
        const data = this.#validate(JSON.parse(raw));
        localStorage.setItem(this.#key, JSON.stringify(data));
        return data;
    }

    static reset() {
        localStorage.removeItem(this.#key);
    }
}
/*
Получить всю статистику:

```
const statistics = GrammarStatisticsStorage.getAll();

console.log(statistics);
```

Экспортировать: (Браузер скачает файл grammar-statistics.json.)
```
GrammarStatisticsStorage.exportJSON();
```


Импортировать:
```
await GrammarStatisticsStorage.importJSON(file);
```

*/