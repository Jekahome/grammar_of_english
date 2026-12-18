'use strict';

class PracticeCorrectIncorrect {
    #container;
    #editor_voice;
    #items = [];
    #completed = new Set();
    #rows = [];
    #errors = new Map();
    #error_labels;
    #statisticsCallback = null;
    #show_sentences = true;
    #round = 0;
    #mic = null;
    #progress;
    #progressText;
    #errorTable;
    #next;
    #check;
    #list;
    #checked = false;
    #practice_id;
    #practice_title;
    #storageWarning = false;
    #accessId = null;
    #accessKeys = [];
    #accessBlocked = false;
    #revision = false;
    #repeat;
    #accessWarning = null;
    #target = 0;

    constructor({container, exercises = [], error_labels = {}, practice_id = null, practice_title = null, is_third_length = false}) {
        if (!container) throw new Error('PracticeCorrectIncorrect: container is required');
        if (practice_id !== null && (typeof practice_id !== 'string' || !practice_id.trim() ||
            typeof practice_title !== 'string' || !practice_title.trim())) {
            throw new Error('PracticeCorrectIncorrect: practice_id and practice_title are required for storage');
        }
        this.#practice_id = practice_id;
        this.#practice_title = practice_title;
        this.#container = container;
        this.#error_labels = {...error_labels};
        for (const [incorrect, correct, explanation, type] of exercises) {
            if (![incorrect, correct, explanation, type].every(v => typeof v === 'string' && v.trim()) || g_textNormalize(incorrect) === g_textNormalize(correct)) {
                throw new Error('Invalid exercise: expected [incorrect, correct, explanation, type]');
            }
            const group = g_textNormalize(correct);
            this.#items.push(
                {sentence: correct, correct, explanation: '', type, valid: true, group},
                {sentence: incorrect, correct, explanation, type, valid: false, group}
            );
            if (!this.#errors.has(type)) {
                this.#errors.set(type, {total: 0, attempts: 0, mistakes: 0, detectionMistakes: 0, correctionMistakes: 0, help: 0});
            }
            this.#errors.get(type).total += 2;
        }
        this.#items = this.#items.map((item, id) => ({...item, id}));
        this.#target = (
            is_third_length && exercises.length > 20
                ? Math.ceil(exercises.length / 3)
                : exercises.length
        ) * 2;
        if (new Set(this.#items.map(item => item.group)).size < 4) {
            throw new Error('At least four distinct correct sentences are required');
        }
        if (typeof GrammarAccess !== 'undefined') {
            this.#accessId = GrammarAccess.resolvePractice(this.#practice_id);
            if (this.#accessId && !GrammarAccess.canOpen(this.#accessId)) {
                this.#accessBlocked = true;
                this.#container.textContent = 'Complete the previous grammar lesson first.';
                return;
            }
            if (this.#accessId) {
                this.#accessKeys = GrammarAccess.exerciseKeys(this.#items);
            }
        }
        this.#editor_voice = new EditorVoice({callback: (result, id) => this.recognition(result, id)});
        this.buildInterface();
        this.#saveCourseProgress();
        if (this.isCompleted()) {
            this.#checked = true;

            for (const item of this.getNextItems(true)) {
                this.buildRow(item);
            }

            for (const row of this.#rows) {
                row.checkbox.disabled = true;
                row.answer.readOnly = true;
                row.mic.disabled = true;
            }

            this.#check.disabled = true;
            this.#next.disabled = true;
            this.updateProgress();
        } else {
            this.nextSentence();
        }
    }

    buildInterface() {
        this.#container.innerHTML = `
            <div class="pci">
                <label><input type="checkbox" class="pci-show" ${this.#show_sentences ? 'checked' : ''}> Show sentences</label>
                <p>Select all correct sentences. Correct the mistakes if you want.</p>
                <div class="pci-list"></div>
                <div class="pci-buttons">
                    <button type="button" class="pci-next">Next</button>
                    <button type="button" class="pci-check">Check</button>
                    <button type="button" class="pci-course-repeat" hidden>Practice again</button>
                </div>
                <div class="practice-progress">
                    <div class="practice-progress-track"><div class="practice-progress-bar"></div></div>
                    <div class="practice-progress-text"></div>
                </div>
                <div class="pci-statistics" hidden></div>
            </div>`;
        const root = this.#container;
        this.#list = root.querySelector('.pci-list');
        this.#next = root.querySelector('.pci-next');
        this.#check = root.querySelector('.pci-check');
        this.#repeat = root.querySelector('.pci-course-repeat');
        this.#progress = root.querySelector('.practice-progress-bar');
        this.#progressText = root.querySelector('.practice-progress-text');
        this.#errorTable = root.querySelector('.pci-statistics');
        root.querySelector('.pci-show').addEventListener('change', e => {
            this.#show_sentences = e.target.checked;
            for (const row of this.#rows) this.setVisibility(row);
        });
        this.#next.addEventListener('click', () => this.nextSentence());
        this.#check.addEventListener('click', () => this.checkAnswers());
        this.#repeat.addEventListener('click', () => {
            if (!this.isCompleted()) return;
            // Retry an unsuccessful storage write before starting optional revision.
            if (!this.#revision && !this.#saveCourseProgress()) return;
            this.#revision = true;
            this.#completed.clear();
            this.nextSentence();
        });
    }

    shuffle(items) {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }

    // Prioritise unfinished items; use completed items as fillers only.
    getNextItems(showCompleted = false) {
        const pending = this.shuffle(
            this.#items.filter(item =>
                showCompleted || !this.#completed.has(item.id)
            )
        );

        if (!pending.length) return [];

        const goodCount = Math.random() < 0.5 ? 2 : 3;
        const result = [];
        const groups = new Set();
        const sentences = new Set();
        const add = item => {
            const key = g_textNormalize(item.sentence);
            if (groups.has(item.group) || sentences.has(key)) return false;
            const limit = item.valid ? goodCount : 4 - goodCount;
            if (result.filter(other => other.valid === item.valid).length >= limit) return false;
            result.push(item);
            groups.add(item.group);
            sentences.add(key);
            return true;
        };
        // Start with an unfinished item, then prefer other unfinished variants.
        for (const item of pending) add(item);
        for (const item of this.shuffle(this.#items.filter(item => this.#completed.has(item.id)))) add(item);
        // Rare collisions between different source sentences: find a valid group
        // while keeping at least one unfinished item in the round.
        if (result.length !== 4) {
            const anchor = pending[0];
            const pool = [...pending, ...this.shuffle(this.#items.filter(item => this.#completed.has(item.id)))];
            const find = (chosen, start) => {
                if (chosen.length === 4) return chosen;
                for (let i = start; i < pool.length; i++) {
                    const item = pool[i];
                    if (chosen.some(other => other.group === item.group || g_textNormalize(other.sentence) === g_textNormalize(item.sentence))) continue;
                    if (chosen.filter(other => other.valid === item.valid).length >= (item.valid ? goodCount : 4 - goodCount)) continue;
                    const found = find([...chosen, item], i + 1);
                    if (found) return found;
                }
                return null;
            };
            const found = find([anchor], 0);
            if (!found) throw new Error('Cannot form four distinct sentence variants');
            return this.shuffle(found);
        }
        return this.shuffle(result);
    }

    nextSentence() {
        if (this.#accessBlocked || this.isCompleted()) return;
        this.stopMicrophone();
        this.#round++;
        this.#checked = false;
        this.#rows = [];
        this.#list.replaceChildren();
        for (const item of this.getNextItems()) this.buildRow(item);
        this.#check.disabled = false;
        this.#next.disabled = true;
        this.updateProgress();
    }

    buildRow(item) {
       
        const el = document.createElement('div');
        el.className = 'pci-item';
        el.innerHTML = `<div class="pci-line">
            <input type="checkbox" class="pci-select" aria-label="Sentence is correct">
            <button type="button" class="pci-listen" title="Listen" aria-label="Listen">${g_icons.listen}</button>
            <textarea class="pci-sentence" rows="2" readonly aria-label="Original sentence"></textarea>
            <button type="button" class="pci-mic" title="Say" aria-label="Say">${g_icons.mic}</button>
            <textarea class="pci-answer" rows="2" placeholder="Your answer (optional)" aria-label="Your answer"></textarea>
            <button type="button" class="pci-help" title="Help" aria-label="Help">${g_icons.help}</button>
        </div><div class="pci-message" aria-live="polite"></div>`;
        const q = selector => el.querySelector(selector);
        const row = {item, el, token: `${this.#round}:${item.id}`, checkbox: q('.pci-select'), sentence: q('.pci-sentence'), answer: q('.pci-answer'), mic: q('.pci-mic'), message: q('.pci-message'), help: q('.pci-help'), helped: false};
        row.sentence.value = item.sentence;
        this.setVisibility(row);
        q('.pci-listen').addEventListener('click', () => {
            this.stopMicrophone();
            this.#editor_voice.speak(item.sentence);
        });
        row.mic.addEventListener('click', () => this.micOn(row));
        row.help.addEventListener('click', () => {
            if (!this.#checked && !row.helped) {
                row.helped = true;
                if (!this.#completed.has(item.id)) {
                    this.#errors.get(item.type).help++;
                    this.saveErrorStatistics([{type: item.type, attempts: 0, mistakes: 0,
                        detectionMistakes: 0, correctionMistakes: 0, help: 1}]);
                }
            }
            this.showMessage(row, 'Help', item.correct, item.explanation || 'Исходное предложение грамматически правильное.');
        });
        this.#rows.push(row);
        this.#list.append(el);
    }

    setVisibility(row) {
        row.sentence.style.visibility = this.#show_sentences ? 'visible' : 'hidden';
        row.sentence.setAttribute('aria-hidden', String(!this.#show_sentences));
        row.sentence.tabIndex = this.#show_sentences ? 0 : -1;
    }

    micOn(row) {
        if (this.#checked) return;

        if (
            this.#mic === row &&
            EditorVoice.speechStart &&
            EditorVoice.activeMicEl === row.mic
        ) {
            this.stopMicrophone();
            return;
        }

        this.stopMicrophone();
        this.#mic = row;
        this.#editor_voice.micOn(row.mic, row.token);
    }

    stopMicrophone() {
        if (!this.#mic) return;
        const row = this.#mic;
        this.#mic = null;
        this.#editor_voice.stopMic(row.mic);
    }

    recognition(result, id = null) {
        if (this.#checked || typeof result !== 'string') return;
        const row = this.#rows.find(r => r.token === id) || (id == null ? this.#mic : null);
        if (!row || row !== this.#mic) return;
        row.answer.value = result;
    }

    showMessage(row, status, correction = '', explanation = '', success = null) {
        row.message.replaceChildren();
        row.message.className = 'pci-message' + (success === null ? '' : success ? ' pci-correct' : ' pci-incorrect');
        const label = document.createElement('strong');
        label.textContent = status;
        row.message.append(label);
        for (const text of [correction, explanation]) {
            if (!text) continue;
            const line = document.createElement('div');
            line.textContent = text;
            row.message.append(line);
        }
    }

    checkAnswers() {
        if (this.#accessBlocked || this.#checked || this.isCompleted()) return;
        if (this.#accessId && !GrammarAccess.canOpen(this.#accessId)) return;
        this.stopMicrophone();
        this.#checked = true;
        const changes = [];
        for (const row of this.#rows) {
            const item = row.item;
            const selectedCorrectly = row.checkbox.checked === item.valid;
            const answer = row.answer.value.trim();
            const correctionCorrect = !answer || g_textNormalize(answer) === g_textNormalize(item.correct);
            const success = selectedCorrectly && correctionCorrect;
            const pending = !this.#completed.has(item.id);
            if (pending && !row.helped) {
                const stats = this.#errors.get(item.type);
                stats.attempts++;
                if (!success) stats.mistakes++;
                if (!selectedCorrectly) stats.detectionMistakes++;
                if (!correctionCorrect) stats.correctionMistakes++;
                changes.push({type: item.type, attempts: 1, mistakes: Number(!success),
                    detectionMistakes: Number(!selectedCorrectly),
                    correctionMistakes: Number(!correctionCorrect), help: 0});
            }
            if (pending && success && !row.helped) this.#completed.add(item.id);
            let status = success ? 'Correct!' : !selectedCorrectly ? 'Incorrect selection.' : 'Incorrect answer.';
            if (row.helped) status += ' (Help used — repeat later.)';
            const explanation = item.valid
                ? (!selectedCorrectly ? 'Исходное предложение грамматически правильное.' : !correctionCorrect ? 'Ответ не совпадает с исходным предложением.' : '')
                : item.explanation;
            this.showMessage(row, status, !item.valid || !success ? item.correct : '', explanation, success);
            row.checkbox.disabled = true;
            row.answer.readOnly = true;
            row.mic.disabled = true;
        }
        this.saveErrorStatistics(changes);
        if (!this.#revision) this.#saveCourseProgress();
        this.#check.disabled = true;
        this.#next.disabled = this.isCompleted();
        this.updateProgress();
    }

    #saveCourseProgress() {
 
        if (!this.#accessId || this.#revision) return true;
        try {
            const keys = GrammarAccess.saveProgress(
                this.#accessId,
                this.#accessKeys,
                [...this.#completed].map(id => this.#accessKeys[id]),
                this.#target
            );
            const saved = new Set(keys);

            this.#completed = new Set(
                this.#items
                    .filter(item => saved.has(this.#accessKeys[item.id]))
                    .map(item => item.id)
            );
            this.#accessWarning?.remove();
            this.#accessWarning = null;
            return true;
        } catch (error) {
            console.error('Cannot save course progress:', error);
            // During construction buildInterface() will replace the container.
            // Show the warning afterwards (and on failed Check).
            if (this.#list && !this.#accessWarning) {
                this.#accessWarning = document.createElement('p');
                this.#accessWarning.setAttribute('role', 'alert');
                this.#accessWarning.textContent = 'Course progress could not be saved. Check browser storage. The next lesson cannot unlock until progress is saved.';
                this.#container.append(this.#accessWarning);
            }
            return false;
        }
    }

    saveErrorStatistics(changes) {
        if (this.#practice_id === null || !changes.length) return;
        try {
            GrammarStatisticsStorage.update(this.#practice_id, this.#practice_title,
                changes.map(row => ({...row, label: Object.hasOwn(this.#error_labels, row.type)
                    ? this.#error_labels[row.type] : row.type})));
        } catch (error) {
            console.error('Cannot save grammar statistics:', error);
            if (!this.#storageWarning) {
                this.#storageWarning = true;
                const warning = document.createElement('p');
                warning.setAttribute('role', 'alert');
                warning.textContent = 'Grammar statistics could not be saved. You can continue the practice.';
                this.#container.append(warning);
            }
        }
    }

    getStatistics() {
        const total = this.#target;
        const completed = Math.min(this.#completed.size, total);

        return {
            total,
            completed,
            percent: total
                ? Math.floor(completed / total * 100)
                : 0
        };
    }

    getErrorStatistics() {
        return [...this.#errors].map(([type, stats]) => ({type, ...stats,
            completed: this.#items.filter(item => item.type === type && this.#completed.has(item.id)).length,
            percent: stats.attempts ? Math.round((stats.attempts - stats.mistakes) / stats.attempts * 100) : null
        }));
    }

    renderErrorStatistics() {
        const stats = this.getErrorStatistics().filter(
            item => item.attempts > 0 || item.help > 0
        );
        this.#errorTable.hidden = stats.length === 0;
        this.#errorTable.replaceChildren();
        if (this.#errorTable.hidden) return;

        const formatType = type => {
            if (Object.hasOwn(this.#error_labels, type)) {
                return this.#error_labels[type];
            }
            const text = String(type).replace(/_/g, ' ');
            return text.charAt(0).toUpperCase() + text.slice(1);
        };
        const level = percent => percent === null ? 'neutral' :
            percent >= 85 ? 'high' : percent >= 70 ? 'medium' : 'low';
        const make = (tag, className, text) => {
            const el = document.createElement(tag);
            if (className) el.className = className;
            if (text !== undefined) el.textContent = text;
            return el;
        };

        const heading = make('h3', 'pci-stats-title', 'Grammar performance');
        const wrapper = make('div', 'pci-stats-table-wrap');
        const table = make('table', 'pci-stats-table');
        const thead = table.createTHead();
        const header = thead.insertRow();
        for (const title of ['Error type', 'Attempts', 'Mistakes', 'Accuracy']) {
            const cell = make('th', '', title);
            cell.scope = 'col';
            header.append(cell);
        }
        const tbody = table.createTBody();
        for (const s of stats) {
            const tr = tbody.insertRow();
            for (const value of [formatType(s.type), s.attempts, s.mistakes]) {
                tr.append(make('td', '', value));
            }
            tr.append(make('td', `pci-accuracy-value pci-level-${level(s.percent)}`,
                s.percent === null ? '—' : `${s.percent}%`));
        }
        wrapper.append(table);

        const chart = make('div', 'pci-accuracy-chart');
        chart.append(make('h4', 'pci-chart-title', 'Accuracy by grammar rule'));
        for (const s of stats) {
            const item = make('div', 'pci-accuracy-item');
            const label = make('div', 'pci-accuracy-label');
            label.append(
                make('span', '', formatType(s.type)),
                make('span', `pci-accuracy-value pci-level-${level(s.percent)}`,
                    s.percent === null ? '—' : `${s.percent}%`)
            );
            const track = make('div', 'pci-accuracy-track');
            const bar = make('div', `pci-accuracy-bar pci-level-${level(s.percent)}`);
            bar.style.width = `${s.percent ?? 0}%`;
            track.setAttribute('aria-hidden', 'true');
            track.append(bar);
            item.append(label, track);
            chart.append(item);
        }
        this.#errorTable.append(heading, wrapper, chart);
    }

    updateProgress() {
        const {total, completed, percent} = this.getStatistics();
        if (this.#accessBlocked || !this.#progress) return;
        this.#repeat.hidden = !this.#accessId || !this.isCompleted();
        this.#progress.style.width = `${percent}%`;
        this.#progressText.textContent = `${percent}% (${completed}/${total})`;
        this.renderErrorStatistics();
        this.#statisticsCallback?.();
    }

    isCompleted() {
        return this.#completed.size >= this.#target;
    }

    attachStatistics(callback) {
        this.#statisticsCallback = callback;
    }
}