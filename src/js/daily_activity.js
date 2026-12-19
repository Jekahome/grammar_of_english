'use strict';

class DailyActivity {
    static storageKey = 'grammar_of_english.daily_activity.v1';
    static eventName = 'daily-activity-change';
    static minGoal = 20;
    static minPlansGoal = 5;
    static defaults = Object.freeze({grammar: 20, words: 60, speaking: 20, en_to_ru: 20, ru_to_en: 20, associations: 20, plans: 5, listening: 20});
    static #legacyDefaults = Object.freeze({grammar: 20, words: 30, speaking: 20, en_to_ru: 10, ru_to_en: 10, associations: 10, plans: 5, listening: 20});
    static categories = ['grammar', 'words', 'speaking', 'plans', 'listening'];
    static wordCategories = ['en_to_ru', 'ru_to_en', 'associations'];
    static goalCategories = ['grammar', ...this.wordCategories, 'speaking', 'plans', 'listening'];
    static #fallback = null;
    

    static today(date = new Date()) {
        const pad = n => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    }

    static #empty(goals = this.defaults) {
        return {version: 5, history: {}, date: this.today(), goals: {...goals},
            counts: {grammar: 0, words: 0, speaking: 0, en_to_ru: 0, ru_to_en: 0, associations: 0, plans: 0, listening: 0}, subtitles: [], planWords: []};
    }

    static #validGoal(n) { return Number.isSafeInteger(n) && n >= 1 && n <= 10000; }

    static #read() {
        let raw;
        try { raw = this.#fallback ?? JSON.parse(localStorage.getItem(this.storageKey)); }
        catch (error) { raw = this.#fallback; }
        const goals = {...this.#legacyDefaults};
        for (const key of this.goalCategories) {
            if (this.#validGoal(raw?.goals?.[key])) goals[key] = raw.goals[key];
        }
        if (raw?.version === 1 && this.#validGoal(raw.goals?.words)) {
            const total = raw.goals.words;
            this.wordCategories.forEach((key, i) => {
                goals[key] = Math.max(1, Math.floor(total / 3) + (i < total % 3 ? 1 : 0));
            });
        }
        goals.words = this.wordCategories.reduce((sum, key) => sum + goals[key], 0);
        const data = this.#empty(goals);
        for (const key of this.goalCategories) {
            const min = key === 'plans' ? this.minPlansGoal : this.minGoal;
            data.goals[key] = Math.max(min, goals[key]);
        }

        data.goals.words = this.wordCategories.reduce(
            (sum, key) => sum + data.goals[key], 0
        );
        if (![1, 2, 3, 4, 5].includes(raw?.version)) return data;
        if (raw.history && typeof raw.history === 'object') {
            for (const [date, day] of Object.entries(raw.history)) {
                if (/^\d{4}-\d{2}-\d{2}$/.test(date) && day?.goals && day?.counts) {
                    data.history[date] = this.#snapshot(day, raw.version >= 5 && this.#validGoal(day.goals.listening));
                }
            }
        }
        // Preserve the last saved day even when the first visit is after midnight.
        if (raw.date !== data.date) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) {
                data.history[raw.date] = this.#snapshot({...raw, goals}, raw.version >= 5);
            }
            return data;
        }
        for (const key of this.goalCategories.filter(key => key !== 'speaking' && key !== 'plans' && (raw.version >= 2 || key === 'grammar') && (key !== 'listening' || raw.version >= 5))) {
            const n = raw.counts?.[key];
            if (Number.isSafeInteger(n) && n >= 0) data.counts[key] = n;
        }
        if (Array.isArray(raw.subtitles)) {
            data.subtitles = [...new Set(raw.subtitles.filter(x => typeof x === 'string'))];
        }
        data.counts.speaking = data.subtitles.length;
        if (Array.isArray(raw.planWords)) {
            data.planWords = [...new Set(raw.planWords.filter(x => typeof x === "string" && x.trim()))];
        }
        data.counts.plans = data.planWords.length;
        data.counts.words = this.wordCategories.reduce((sum, key) => sum + data.counts[key], 0);
        return data;
    }

    // A historical day without a Listening goal keeps its original four-direction scoring.
    static #snapshot(data, withListening = this.#validGoal(data.goals?.listening)) {
        const goals = {}, counts = {};
        for (const key of this.goalCategories) {
            if (key === 'listening' && !withListening) continue;
            goals[key] = this.#validGoal(data.goals?.[key]) ? data.goals[key] : this.defaults[key];
            const n = data.counts?.[key];
            counts[key] = Number.isSafeInteger(n) && n >= 0 ? n : 0;
        }
        goals.words = this.wordCategories.reduce((sum, key) => sum + goals[key], 0);
        counts.words = this.wordCategories.reduce((sum, key) => sum + counts[key], 0);
        return {goals, counts};
    }

    static #write(data) {
        data.history[data.date] = this.#snapshot(data);
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            this.#fallback = null;
        } catch (error) {
            this.#fallback = data;
            console.warn('DailyActivity: storage unavailable; using session memory.', error);
        }
        window.dispatchEvent(new Event(this.eventName));
    }

    // Export the normalized state, including history, rollover and session fallback.
    static getBackupData() {
        const data = this.#read();
        data.history[data.date] = this.#snapshot(data);
        return data;
    }

    // Called only after all imported stores have been saved successfully.
    static refreshAfterImport() {
        this.#fallback = null;
        window.dispatchEvent(new Event(this.eventName));
    }

    static getToday() {
        const {date, goals, counts} = this.#read();
        return this.#summarize(date, goals, counts);
    }

    static #summarize(date, goals, counts) {
        const withListening = this.#validGoal(goals.listening);
        const categories = this.categories.filter(key => key !== 'listening' || withListening);
        const goalCategories = this.goalCategories.filter(key => key !== 'listening' || withListening);
        const progress = Object.fromEntries(goalCategories.map(key =>
            [key, Math.min(100, counts[key] / goals[key] * 100)]));
        progress.words = this.wordCategories.reduce((sum, key) => sum + progress[key], 0) / 3;
        return {date, goals, counts, progress, categories,
            percent: Math.floor(categories.reduce((sum, key) => sum + progress[key], 0) / categories.length)};
    }

    static getHistory(days = 90) {
        if (!Number.isSafeInteger(days) || days < 1 || days > 3660) throw new RangeError('Invalid period');
        const data = this.#read();
        const history = {...data.history, [data.date]: this.#snapshot(data)};
        const first = Object.keys(history).sort()[0];
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() - days + 1);
        const result = [];
        for (let i = 0; i < days; i++) {
            const key = this.today(date);
            const day = history[key];
            result.push(day ? {...this.#summarize(key, day.goals, day.counts), known: true}
                : {date: key, known: key >= first, percent: 0, counts: null, progress: null});
            date.setDate(date.getDate() + 1);
        }
        return result;
    }

    static setGoals(goals) {
        const data = this.#read();
       
        for (const key of this.goalCategories) {
            let min = key === 'plans' ? this.minPlansGoal : this.minGoal;
            if (!this.#validGoal(goals[key]) || goals[key] < min) {
                throw new Error(`Goals must be whole numbers from ${min} to 10000.`);
            }
        }
        data.goals = Object.fromEntries(this.goalCategories.map(key => [key, goals[key]]));
        data.goals.words = this.wordCategories.reduce((sum, key) => sum + goals[key], 0);
        this.#write(data);
    }

    static addGrammar() { this.#increment('grammar'); }
    static addListening() { this.#increment('listening'); }
    static addWord(category) {
        if (!this.wordCategories.includes(category)) return false;
        this.#increment(category);
        return true;
    }

    static #increment(key) {
        const data = this.#read();
        if (data.counts[key] >= Number.MAX_SAFE_INTEGER) return;
        data.counts[key]++;
        data.counts.words = this.wordCategories.reduce((sum, key) => sum + data.counts[key], 0);
        this.#write(data);
    }

    static addPlan(word) {
        if (typeof word !== 'string' || !word.trim()) return false;
        const data = this.#read();
        const key = word.trim().toLowerCase().replace(/\s+/g, ' ');
        if (data.planWords.includes(key)) return false;
        data.planWords.push(key);
        data.counts.plans = data.planWords.length;
        this.#write(data);
        return true;
    }

    static addSubtitle(book, index) {
        if (typeof book !== 'string' || !book || !Number.isSafeInteger(index) || index < 0) return false;
        const data = this.#read();
        const key = JSON.stringify([book, index]);
        if (data.subtitles.includes(key)) return false;
        data.subtitles.push(key);
        data.counts.speaking = data.subtitles.length;
        this.#write(data);
        return true;
    }

    static subscribe(callback) {
        const storage = event => {
            if (event.key === this.storageKey || event.key === null) callback();
        };
        window.addEventListener(this.eventName, callback);
        window.addEventListener('storage', storage);
        window.addEventListener('pageshow', callback);
        document.addEventListener('visibilitychange', callback);
        // Refresh when the local calendar day changes, including while a page stays open.
        let date = this.today();
        setInterval(() => {
            const next = this.today();
            if (date !== next) { date = next; callback(); }
        }, 15000);
    }
}

class DailyActivityWidget {
    static labels = {grammar: 'Grammar', words: 'Words', speaking: 'Speaking', en_to_ru: 'En to Ru', ru_to_en: 'Ru to En', associations: 'Associations', plans: 'Plans', listening: 'Listening'};

    static mountHeader() {
        const menu = document.getElementById('menu-bar');
        if (!menu || document.getElementById('daily-activity-header')) return;
        const widget = document.createElement('div');
        widget.id = 'daily-activity-header';
        widget.className = 'daily-activity-header';
        const title = document.createElement('span');
        title.className = 'daily-activity-title';
        const bar = document.createElement('div');
        bar.className = 'daily-activity-bar';
        const segments = {};
        for (const key of DailyActivity.categories) {
            const track = document.createElement('div');
            track.className = `daily-activity-track daily-activity-${key}`;
            track.setAttribute('role', 'progressbar');
            track.setAttribute('aria-label', this.labels[key]);
            track.setAttribute('aria-valuemin', '0');
            track.setAttribute('aria-valuemax', '100');
            const fill = document.createElement('span');
            const parts = {};
            if (key === 'words') {
                for (const wordKey of DailyActivity.wordCategories) {
                    const part = document.createElement('div');
                    const partFill = document.createElement('span');
                    part.className = 'daily-activity-word-part';
                    part.appendChild(partFill);
                    track.appendChild(part);
                    parts[wordKey] = partFill;
                }
            } else track.appendChild(fill);
            bar.appendChild(track);
            segments[key] = {track, fill, parts};
        }
        widget.append(title, bar);
        const right = menu.querySelector('.right-buttons');
        menu.insertBefore(widget, right?.parentElement === menu ? right : null);
        const refresh = () => {
            const data = DailyActivity.getToday();
            title.textContent = `Today ${data.percent}%`;
            const descriptions = [];
            for (const key of DailyActivity.categories) {
                const {track, fill, parts} = segments[key];
                const percent = data.progress[key];
                let description = `${this.labels[key]}: ${data.counts[key]}/${data.goals[key]}`;
                if (key === 'words') {
                    description = `Words: ${Math.floor(percent)}%`;
                    for (const wordKey of DailyActivity.wordCategories) {
                        parts[wordKey].style.width = `${data.progress[wordKey]}%`;
                        description += `\n  ${this.labels[wordKey]}: ${data.counts[wordKey]}/${data.goals[wordKey]}`;
                    }
                } else fill.style.width = `${percent}%`;
                track.setAttribute('aria-valuenow', String(Math.floor(percent)));
                track.setAttribute('aria-valuetext', description);
                descriptions.push(description);
            }
            widget.title = descriptions.join('\n');
        };
        DailyActivity.subscribe(refresh);
        refresh();
    }

    static mountHistory(container) {
        if (!container || container.dataset.activityMounted) return;
        container.dataset.activityMounted = 'true';
        container.classList.add('daily-activity-history');
        const period = document.createElement('select');
        period.setAttribute('aria-label', 'Activity period');
        for (const [value, label] of [[30,'Last 30 days'],[90,'Last 90 days'],[365,'Last 365 days']]) {
            const option = document.createElement('option');
            option.value = value; option.textContent = label; period.appendChild(option);
        }
        period.value = '90';
        const summary = document.createElement('p');
        const scroll = document.createElement('div'); scroll.className = 'daily-history-scroll';
        const grid = document.createElement('div'); grid.className = 'daily-history-grid'; scroll.appendChild(grid);
        const legend = document.createElement('p'); legend.className = 'daily-history-legend';
        for (const [level, label] of [['unknown','No data'],['0','0%'],['1','1–24%'],['2','25–49%'],['3','50–74%'],['4','75–99%'],['5','100%']]) {
            const item = document.createElement('span');
            const swatch = document.createElement('span');
            swatch.className = `daily-history-cell level-${level}`;
            item.append(swatch, document.createTextNode(label)); legend.appendChild(item);
        }
        const detail = document.createElement('div'); detail.className = 'daily-history-detail';
        container.append(period, summary, scroll, legend, detail);
        let selected = DailyActivity.today();
        const showDay = day => {
            detail.replaceChildren();
            const title = document.createElement('strong');
            title.textContent = `${day.date} — ${day.known ? day.percent + '%' : 'No data'}`;
            detail.appendChild(title);
            if (!day.counts) return;
            for (const key of day.categories) {
                const row = document.createElement('div'); row.className = 'daily-history-row';
                const label = document.createElement('span'); label.textContent = this.labels[key];
                const track = document.createElement('div'); track.className = `daily-activity-track daily-activity-${key}`;
                const fill = document.createElement('span'); fill.style.width = `${day.progress[key]}%`; track.appendChild(fill);
                const count = document.createElement('span'); count.textContent = `${day.counts[key]}/${day.goals[key]}`;
                row.append(label, track, count); detail.appendChild(row);
                if (key === 'words') {
                    const words = document.createElement('small');
                    words.textContent = DailyActivity.wordCategories.map(k => `${this.labels[k]}: ${day.counts[k]}/${day.goals[k]}`).join(' · ');
                    detail.appendChild(words);
                }
            }
        };
        const refresh = () => {
            const days = DailyActivity.getHistory(Number(period.value));
            const known = days.filter(d => d.known);
            const active = known.filter(d => d.counts && d.categories.some(k => d.counts[k] > 0));
            const full = known.filter(d => d.percent === 100);
            const average = known.length ? Math.round(known.reduce((sum,d) => sum+d.percent,0)/known.length) : 0;
            summary.textContent = `Active days: ${active.length} / ${known.length} · Goal reached: ${full.length} · Average: ${average}%`;
            grid.replaceChildren();
            const start = new Date(days[0].date + 'T12:00:00');
            grid.setAttribute('aria-label', 'Activity calendar, Monday through Sunday, one column per week');
            const offset = (start.getDay()+6)%7;
            for (let i=0;i<offset;i++) grid.appendChild(document.createElement('span'));
            for (const day of days) {
                const cell = document.createElement('button'); cell.type = 'button';
                const level = !day.known ? 'unknown' : day.percent === 100 ? '5' : day.percent === 0 ? '0' : String(Math.min(4,Math.floor(day.percent/25)+1));
                cell.className = `daily-history-cell level-${level}`;
                cell.title = `${day.date}: ${day.known ? day.percent+'%' : 'No data'}` + (day.counts ? '\n'+day.categories.map(k => `${this.labels[k]}: ${day.counts[k]}/${day.goals[k]}`).join('\n') : '');
                cell.setAttribute('aria-label', cell.title);
                cell.addEventListener('mouseenter', () => showDay(day));
                cell.addEventListener('focus', () => showDay(day));
                cell.addEventListener('click', () => { selected = day.date; showDay(day); });
                grid.appendChild(cell);
            }
            showDay(days.find(d => d.date === selected) || days.at(-1));
        };
        period.addEventListener('change', refresh);
        DailyActivity.subscribe(refresh); refresh();
    }

    static mountSettings(container) {
        if (!container || container.dataset.activityMounted) return;
        container.dataset.activityMounted = 'true';
        container.classList.add('daily-activity-settings');
        const form = document.createElement('form');
        const fields = {}, summaries = {};
        for (const key of DailyActivity.goalCategories) {
            if (key === 'en_to_ru') {
                const heading = document.createElement('div');
                heading.className = 'daily-activity-words-heading';
                heading.textContent = 'Words';
                form.appendChild(heading);
            }
            const row = document.createElement('label');
            row.className = 'daily-activity-setting' + (DailyActivity.wordCategories.includes(key) ? ' daily-activity-word-setting' : '');
            const label = document.createElement('span');
            label.textContent = this.labels[key];
            const input = document.createElement('input');
            input.type = 'number';
            input.min = String(
                key === 'plans'
                    ? DailyActivity.minPlansGoal
                    : DailyActivity.minGoal
            );
            input.max = '10000';
            input.step = '1';
            input.required = true;
            const summary = document.createElement('span');
            summary.className = 'daily-activity-summary';
            row.append(label, input, summary);
            form.appendChild(row);
            fields[key] = input; summaries[key] = summary;
        }
        const save = document.createElement('button');
        save.type = 'submit'; save.textContent = 'Save daily goals';
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        form.append(save, status);
        container.appendChild(form);
        let previousGoals = {};
        const refresh = () => {
            const data = DailyActivity.getToday();
            for (const key of DailyActivity.goalCategories) {
                if (previousGoals[key] !== data.goals[key]) fields[key].value = data.goals[key];
                summaries[key].textContent = `Today: ${data.counts[key]} / ${data.goals[key]}`;
            }
            previousGoals = data.goals;
        };
        form.addEventListener('submit', event => {
            event.preventDefault();
            try {
                DailyActivity.setGoals(Object.fromEntries(DailyActivity.goalCategories.map(key => [key, fields[key].valueAsNumber])));
                status.textContent = 'Saved.';
            } catch (error) { status.textContent = error.message; }
        });
        DailyActivity.subscribe(refresh);
        refresh();
    }
}

// Also works when the script is loaded after DOMContentLoaded.
function initDailyActivity() {
    DailyActivityWidget.mountHeader();
    DailyActivityWidget.mountSettings(document.getElementById('daily_activity_settings'));
    DailyActivityWidget.mountHistory(document.getElementById('daily_activity_history'));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDailyActivity, {once: true});
else initDailyActivity();