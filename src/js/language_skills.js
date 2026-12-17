'use strict';

// Today's accepted practice answers only. No audio, answer text or history is stored.
class LanguageSkills {
    static storageKey = 'grammar_of_english.language_skills.v1';
    static eventName = 'language-skills-change';
    static bits = Object.freeze({speaking: 1, listening: 2, writing: 4, reading: 8});
    static #inputs = new WeakMap();
    static #fallback = null;

    static today() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    static #empty() { return {version: 1, date: this.today(), entries: []}; }

    static validateData(data) {
        const date = typeof data?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
            ? new Date(data.date + 'T00:00:00Z') : null;
        if (data?.version !== 1 || !date || !Number.isFinite(date.getTime()) ||
            date.toISOString().slice(0, 10) !== data.date || !Array.isArray(data.entries)) {
            throw new Error('Invalid language skills data');
        }
        const ids = new Set();
        const entries = data.entries.map(row => {
            if (!row || typeof row.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(row.id) || ids.has(row.id) ||
                !Number.isInteger(row.eligible) || row.eligible < 1 || row.eligible > 15 ||
                !Number.isInteger(row.used) || row.used < 0 || row.used > 15 || (row.used & ~row.eligible)) {
                throw new Error('Invalid language skills entry');
            }
            ids.add(row.id);
            return {id: row.id, eligible: row.eligible, used: row.used};
        });
        return {version: 1, date: data.date, entries};
    }

    static getBackupData() {
        try {
            const raw = this.#fallback ?? JSON.parse(localStorage.getItem(this.storageKey));
            if (!raw || raw.date !== this.today()) return this.#empty();
            return this.validateData(raw);
        } catch (error) {
            console.warn('Cannot read language skills:', error);
            return this.#empty();
        }
    }

    static record(row, date) {
        if (date !== this.today()) return false;
        const data = this.getBackupData();
        const entry = data.entries.find(item => item.id === row.id);
        if (entry) {
            const used = entry.used | (row.used & entry.eligible);
            if (used === entry.used) return false;
            entry.used = used;
        } else {
            data.entries.push({id: row.id, eligible: row.eligible, used: row.used});
        }
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            this.#fallback = null;
        } catch (error) {
            this.#fallback = data;
            console.warn('LanguageSkills: using session memory.', error);
        }
        window.dispatchEvent(new Event(this.eventName));
        return true;
    }

    static getToday() {
        const data = this.getBackupData();
        const skills = {};
        for (const [key, bit] of Object.entries(this.bits)) {
            let total = 0, used = 0;
            for (const row of data.entries) {
                if (row.eligible & bit) total++;
                if (row.used & bit) used++;
            }
            skills[key] = {used, total, percent: total ? Math.round(100 * used / total) : null};
        }
        return {date: data.date, answers: data.entries.length, skills};
    }

    static refreshAfterImport() {
        this.#fallback = null;
        window.dispatchEvent(new Event(this.eventName));
    }

    static begin(options) {
        return new LanguageSkillAttempt(options);
    }

    // One capturing listener per field. Programmatic input events never imply writing.
    static bindInput(field, attempt) {
        if (!field) return;
        if (!this.#inputs.has(field)) {
            field.addEventListener('input', event => {
                const current = this.#inputs.get(field);
                if (!current || !event.isTrusted) return;
                const pasted = /paste|drop|yank/i.test(event.inputType || '');
                current.setSource(pasted ? null : 'writing', field.value);
            }, true);
        }
        this.#inputs.set(field, attempt);
    }

    static markSpeech(field, value = field?.value) {
        this.#inputs.get(field)?.setSource('speaking', value);
    }

    static clearInput(field) {
        this.#inputs.get(field)?.setSource(null, '');
    }

    // Used by EditorSymbol's existing correctness callback for optional word spelling/pronunciation.
    static noteInputResult(field, correct) {
        if (correct) this.#inputs.get(field)?.noteWordAnswer();
    }

    // CSS visibility, not eye tracking. Off-screen text is still treated as available to read.
    static visible(element) {
        if (!element || !element.isConnected || !element.textContent.trim()) return false;
        // A subtitle may contain coloured word spans. Inspect actual text nodes,
        // not just the parent colour (a transparent parent can have visible children).
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode;
            if (!node.nodeValue.trim()) continue;
            const parent = node.parentElement;
            const style = getComputedStyle(parent);
            if (['hidden', 'collapse'].includes(style.visibility) || parseFloat(style.fontSize) === 0 ||
                style.color === 'transparent' || /^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(style.color)) continue;
            let hidden = false;
            for (let el = parent; el; el = el.parentElement) {
                const css = getComputedStyle(el);
                if (css.display === 'none' || Number(css.opacity) === 0 || css.contentVisibility === 'hidden') {
                    hidden = true;
                    break;
                }
            }
            if (!hidden) {
                const range = document.createRange();
                range.selectNodeContents(node);
                if (range.getClientRects().length > 0) return true;
            }
        }
        return false;
    }

    // Observe the actual book audio, not the student's recorded audio or a play-button click.
    static watchMedia(audio, context) {
        let lastAttempt = null;
        const sample = (allowPaused = false) => {
            const current = context();
            if (lastAttempt && lastAttempt !== current?.attempt) lastAttempt.resetMedia();
            lastAttempt = current?.attempt ?? null;
            if (current) current.attempt.mediaSample(audio, current.start, current.end, allowPaused);
        };
        const reset = () => lastAttempt?.resetMedia();
        audio.addEventListener('playing', () => sample());
        audio.addEventListener('timeupdate', () => sample());
        audio.addEventListener('pause', () => { sample(true); reset(); });
        for (const event of ['seeking', 'seeked', 'ratechange', 'volumechange', 'waiting', 'stalled', 'emptied']) {
            audio.addEventListener(event, reset);
        }
    }
}

// One instance per displayed task (five instances per Plans group).
// Practices pass only task context, recognition origin and their existing success signal.
class LanguageSkillAttempt {
    #field;
    #prompt;
    #reading;
    #blocked;
    #word;
    #eligible;
    #date;
    #id;
    #source = null;
    #value = '';
    #cueSeen = false;
    #readSeen = false;
    #blockedSeen = false;
    #heard = false;
    #wordUsed = 0;
    #committed = null;
    #lastMedia = null;
    #ranges = [];

    constructor({field = null, prompt = () => false, reading = prompt,
        blocked = () => false, listening = false, word = false} = {}) {
        this.#field = field;
        this.#prompt = prompt;
        this.#reading = reading;
        this.#blocked = blocked;
        this.#word = word;
        const b = LanguageSkills.bits;
        this.#eligible = b.reading | (field ? b.speaking | b.writing : 0) | (listening ? b.listening : 0);
        this.#date = LanguageSkills.today();
        this.#id = crypto.randomUUID();
        LanguageSkills.bindInput(field, this);
        this.observe();
    }

    #ensureDate() {
        const date = LanguageSkills.today();
        if (date === this.#date) return;
        this.#date = date;
        this.#id = crypto.randomUUID();
        this.#source = null;
        this.#value = '';
        this.#cueSeen = this.#readSeen = this.#blockedSeen = this.#heard = false;
        this.#wordUsed = 0;
        this.#committed = null;
        this.#ranges = [];
        this.resetMedia();
    }

    observe() {
        this.#ensureDate();
        this.#cueSeen ||= Boolean(this.#prompt());
        this.#readSeen ||= Boolean(this.#reading());
        this.#blockedSeen ||= Boolean(this.#blocked());
    }

    setSource(source, value) {
        this.observe();
        this.#source = source;
        this.#value = String(value ?? '');
    }

    #inputBits() {
        if (!this.#field || !this.#value.trim() || this.#field.value !== this.#value) return 0;
        return LanguageSkills.bits[this.#source] || 0;
    }

    // Pass this to EditorVoice.speak. A cancelled/failed utterance does not count.
    audioEvidence() {
        this.observe();
        const date = this.#date;
        let started = false, cancelled = false;
        return {
            start: () => { if (!cancelled && date === LanguageSkills.today()) { this.observe(); started = true; } },
            end: () => {
                if (cancelled || !started || date !== LanguageSkills.today()) return;
                this.observe();
                if (!this.#cueSeen && !this.#blockedSeen) this.#heard = true;
            },
            cancel: () => { cancelled = true; started = false; }
        };
    }

    resetMedia() { this.#lastMedia = null; }

    mediaSample(audio, start, end, allowPaused = false) {
        this.observe();
        if (!(this.#eligible & LanguageSkills.bits.listening) || this.#cueSeen || this.#blockedSeen ||
            audio.seeking || audio.muted || audio.volume <= 0 || (!allowPaused && audio.paused) ||
            !Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
            this.resetMedia();
            return;
        }
        const now = performance.now() / 1000;
        const time = audio.currentTime;
        const previous = this.#lastMedia;
        this.#lastMedia = {audio, time, now};
        if (!previous || previous.audio !== audio) return;
        const delta = time - previous.time;
        // Reject seeks/jumps; count only elapsed playback of the current subtitle.
        if (delta <= 0 || delta > (now - previous.now) * Math.abs(audio.playbackRate || 1) + 0.35) return;
        const a = Math.max(start, previous.time), b = Math.min(end, time);
        if (b <= a) return;
        this.#ranges.push([a, b]);
        this.#ranges.sort((x, y) => x[0] - y[0]);
        const merged = [];
        for (const range of this.#ranges) {
            const last = merged.at(-1);
            if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
            else merged.push([...range]);
        }
        this.#ranges = merged;
        const covered = merged.reduce((sum, range) => sum + range[1] - range[0], 0);
        // Small tolerance for media event cadence, never credit a click or a seek alone.
        if (covered >= end - start - Math.min(0.15, (end - start) * 0.1)) this.#heard = true;
    }

    noteWordAnswer() {
        if (!this.#word) return;
        this.observe();
        this.#wordUsed |= this.#inputBits();
        // The radio answer remains the daily activity unit. A successful optional word
        // answer before or after it can enrich that same unit without increasing the total.
        if (this.#committed) {
            this.#committed.used |= this.#wordUsed;
            LanguageSkills.record(this.#committed, this.#date);
        }
    }

    complete() {
        this.observe();
        if (this.#committed) return false;
        const b = LanguageSkills.bits;
        let used = this.#word ? this.#wordUsed : this.#inputBits();
        if (this.#readSeen) used |= b.reading;
        if (this.#heard && !this.#cueSeen && !this.#blockedSeen) used |= b.listening;
        this.#committed = {id: this.#id, eligible: this.#eligible, used: used & this.#eligible};
        LanguageSkills.record(this.#committed, this.#date);
        return true;
    }
}

class LanguageSkillsWidget {
    static mount(container = document.getElementById('language_skills_balance')) {
        if (!container || container.dataset.skillsMounted) return;
        container.dataset.skillsMounted = 'true';
        container.classList.add('language-skills');
        const grid = document.createElement('div');
        grid.className = 'language-skills-grid';
        const items = {};
        for (const key of Object.keys(LanguageSkills.bits)) {
            const label = key[0].toUpperCase() + key.slice(1);
            const item = document.createElement('div');
            item.className = `language-skills-item language-skills-${key}`;
            const ring = document.createElement('div');
            ring.className = 'language-skills-ring';
            ring.setAttribute('role', 'img');
            const value = document.createElement('span');
            value.className = 'language-skills-value';
            ring.append(value);
            const name = document.createElement('strong');
            name.textContent = label;
            const count = document.createElement('span');
            count.className = 'language-skills-count';

            item.append(ring, name, count);
            grid.append(item);
            items[key] = {item, ring, value, label, count};
        }
        const note = document.createElement('p');
        note.className = 'language-skills-note';
        container.replaceChildren(grid, note);
        let date = LanguageSkills.today();
        const refresh = () => {
            const data = LanguageSkills.getToday();
            date = data.date;
            for (const [key, ui] of Object.entries(items)) {
                const s = data.skills[key];
                ui.value.textContent = s.percent === null ? '—' : `${s.percent}%`;
                ui.count.textContent = `${s.used} / ${s.total} exercises`;
                ui.ring.style.setProperty('--skills-progress', `${s.percent ?? 0}%`);
                const description = s.total ? `${ui.label}: ${s.used} / ${s.total} eligible answers (${s.percent}%)`
                    : `${ui.label}: no eligible answers yet today`;
                ui.item.title = description;
                ui.ring.setAttribute('aria-label', description);
            }
            note.textContent = data.answers ? '' : 'No completed practice answers recorded today.';
            note.hidden = Boolean(data.answers);
        };
        window.addEventListener(LanguageSkills.eventName, refresh);
        window.addEventListener('storage', event => {
            if (event.key === LanguageSkills.storageKey || event.key === null) refresh();
        });
        window.addEventListener('pageshow', refresh);
        document.addEventListener('visibilitychange', refresh);
        setInterval(() => { if (date !== LanguageSkills.today()) refresh(); }, 15000);
        refresh();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => LanguageSkillsWidget.mount(), {once: true});
} else LanguageSkillsWidget.mount();