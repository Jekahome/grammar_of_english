'use strict';

// A portable backup of the independent localStorage stores.
class UserDataBackup {
    static #object(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    static #require(condition, message) {
        if (!condition) throw new Error(message);
    }

    static #date(value) {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const date = new Date(value + 'T00:00:00Z');
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }

    static #strings(values, label, check = value => Boolean(value.trim())) {
        this.#require(Array.isArray(values) && values.every(value =>
            typeof value === 'string' && check(value)) && new Set(values).size === values.length,
            'Invalid ' + label);
        return [...values];
    }

    static #exerciseKey(key) {
        try {
            const outer = JSON.parse(key);
            if (!Array.isArray(outer) || outer.length !== 2 || typeof outer[0] !== 'string' ||
                !Number.isSafeInteger(outer[1]) || outer[1] < 0) return false;
            const item = JSON.parse(outer[0]);
            return Array.isArray(item) && item.length === 4 && typeof item[0] === 'boolean' &&
                item.slice(1).every(value => typeof value === 'string' && value.trim());
        } catch { return false; }
    }

    static #validateAccess(data) {
        this.#require(this.#object(data) && data.version === 1 && this.#object(data.lessons),
            'Invalid grammar course progress');
        const lessons = {};
        for (const [id, row] of Object.entries(data.lessons)) {
            // Retain valid future lesson IDs, but never allow prototype keys.
            this.#require(/^[a-zA-Z0-9_-]+$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id) &&
                this.#object(row) && Number.isSafeInteger(row.total) && row.total > 0 &&
                (row.completedAt === null || (typeof row.completedAt === 'string' && Number.isFinite(Date.parse(row.completedAt)))),
                'Invalid course lesson: ' + id);
            const keys = this.#strings(row.keys, 'exercise identifiers: ' + id, key => this.#exerciseKey(key));
            this.#require(keys.length <= row.total, 'Invalid completed exercise count: ' + id);
            // completedAt may legitimately remain set after the exercise collection changes.
            lessons[id] = {keys, total: row.total, completedAt: row.completedAt};
        }
        return {version: 1, lessons};
    }

    static #snapshot(data, label, withListening = false) {
        this.#require(this.#object(data) && this.#object(data.goals) && this.#object(data.counts),
            'Invalid activity: ' + label);
        const goals = {}, counts = {};
        for (const key of DailyActivity.goalCategories) {
            if (key === 'listening' && !withListening) continue;
            // Historical goals may predate the current minimums of 20 and 5.
            const goal = data.goals[key], count = data.counts[key];
            this.#require(Number.isSafeInteger(goal) && goal >= 1 && goal <= 10000 &&
                Number.isSafeInteger(count) && count >= 0, 'Invalid activity values: ' + label + ' / ' + key);
            goals[key] = goal;
            counts[key] = count;
        }
        goals.words = DailyActivity.wordCategories.reduce((sum, key) => sum + goals[key], 0);
        counts.words = DailyActivity.wordCategories.reduce((sum, key) => sum + counts[key], 0);
        this.#require(Number.isSafeInteger(counts.words) && data.goals.words === goals.words && data.counts.words === counts.words,
            'Invalid vocabulary totals: ' + label);
        return {goals, counts};
    }

    static #subtitleKey(key) {
        try {
            const pair = JSON.parse(key);
            return Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' &&
                Boolean(pair[0]) && Number.isSafeInteger(pair[1]) && pair[1] >= 0;
        } catch { return false; }
    }

    static #validateActivity(data) {
        this.#require(this.#object(data) && [4, 5].includes(data.version) && this.#date(data.date) && this.#object(data.history),
            'Invalid daily activity or unsupported version');
        const current = this.#snapshot(data, data.date, data.version === 5);
        const subtitles = this.#strings(data.subtitles, 'subtitle identifiers', key => this.#subtitleKey(key));
        const planWords = this.#strings(data.planWords, 'plan words');
        this.#require(current.counts.speaking === subtitles.length && current.counts.plans === planWords.length,
            'Inconsistent subtitle or plan counts');
        const history = {};
        for (const [date, day] of Object.entries(data.history)) {
            this.#require(this.#date(date), 'Invalid activity history date: ' + date);
            // v5 history may contain pre-Listening days (both fields absent).
            const withListening = data.version === 5 &&
                (Object.hasOwn(day?.goals ?? {}, 'listening') || Object.hasOwn(day?.counts ?? {}, 'listening'));
            history[date] = this.#snapshot(day, date, withListening);
        }
        history[data.date] = {goals: {...current.goals}, counts: {...current.counts}};
        return {version: data.version, history, date: data.date, ...current, subtitles, planWords};
    }

    static getData() {
        const rawAccess = localStorage.getItem(GrammarAccess.storageKey);
        return {
            version: 2,
            exported_at: new Date().toISOString(),
            grammar_statistics: GrammarStatisticsStorage.getAll(),
            grammar_access: this.#validateAccess(rawAccess === null ? {version: 1, lessons: {}} : JSON.parse(rawAccess)),
            daily_activity: this.#validateActivity(DailyActivity.getBackupData()),
            language_skills: LanguageSkills.getBackupData()
        };
    }

    static exportJSON() {
        const json = JSON.stringify(this.getData(), null, 2);
        const url = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = `english-learning-backup-${DailyActivity.today()}.json`;
        document.body.append(link);
        try { link.click(); }
        finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    }

    // Validate the entire file before touching any store. Restore originals on write failure.
    static async importJSON(file) {
        const raw = typeof file === 'string' ? file : await file.text();
        const data = JSON.parse(raw);
        this.#require(this.#object(data), 'Invalid backup file');
        if (data.version === 1) {
            // Original statistics-only export; never touch course progress or activity.
            await GrammarStatisticsStorage.importJSON(raw);
            return {legacy: true};
        }
        this.#require(data.version === 2 && typeof data.exported_at === 'string' &&
            Number.isFinite(Date.parse(data.exported_at)), 'Invalid backup or unsupported version');
        const entries = [
            [GrammarStatisticsStorage.storageKey, GrammarStatisticsStorage.validateData(data.grammar_statistics)],
            [GrammarAccess.storageKey, this.#validateAccess(data.grammar_access)],
            [DailyActivity.storageKey, this.#validateActivity(data.daily_activity)]
        ];
        // Older v2 backups have no skills field; leave the existing skills untouched.
        if (Object.hasOwn(data, 'language_skills')) {
            entries.push([LanguageSkills.storageKey, LanguageSkills.validateData(data.language_skills)]);
        }
        for (const entry of entries) entry[1] = JSON.stringify(entry[1]);
        const previous = entries.map(([key]) => [key, localStorage.getItem(key)]);
        const written = [];
        try {
            for (const [key, value] of entries) {
                localStorage.setItem(key, value);
                written.push(key);
            }
        } catch (error) {
            let rollbackFailed = false;
            for (const [key, value] of previous.reverse()) {
                if (!written.includes(key)) continue;
                try {
                    if (value === null) localStorage.removeItem(key);
                    else localStorage.setItem(key, value);
                } catch (restoreError) {
                    rollbackFailed = true;
                    console.error('Backup rollback failed:', restoreError);
                }
            }
            if (rollbackFailed) throw new Error('Storage write and rollback failed. Keep your backup file.');
            throw error;
        }
        // Same-tab localStorage writes do not fire a storage event.
        try { DailyActivity.refreshAfterImport(); } catch (error) { console.error(error); }
        try { GrammarAccess.refresh(); } catch (error) { console.error(error); }
        if (Object.hasOwn(data, 'language_skills')) {
            try { LanguageSkills.refreshAfterImport(); } catch (error) { console.error(error); }
        }
        return {legacy: false};
    }
}