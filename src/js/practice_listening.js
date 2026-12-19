'use strict';

class PracticeListening {
    static types = {
        complete: 'Complete the sentence',
        missing: 'Missing words',
        riddle: 'Listen and guess'
    };

    #container;
    #topics;
    #exercises;
    #voice = null;
    #recognizer = null;
    #mic = null;
    #recording = false;
    #round = 0;
    #serial = 0;
    #current = null;
    #queue = [];
    #playToken = 0;
    #playing = false;
    #timer = null;
    #toneContext = null;
    #oscillator = null;
    #utterance = null;
    #ui = {};
    #skills = null;

    constructor({container, topics = [], exercises = {}}) {
        if (!container) throw new Error('PracticeListening: container is required');
        this.#container = container;
        this.#topics = topics;
        this.#exercises = exercises;
        if (typeof EditorVoice !== 'undefined' && 'webkitSpeechRecognition' in window) {
            this.#voice = new EditorVoice({
                callback: (result, id) => this.#recognition(result, id)
            });
            this.#recognizer = EditorVoice.recognizer;
            // Do not replace EditorVoice's own handlers.
            this.#recognizer.addEventListener('end', () => this.#recordingEnded());
            this.#recognizer.addEventListener('error', () => this.#recordingEnded());
        }

        this.#build();
        this.#changeSelection();
    }

    #build() {
        this.#container.innerHTML = `
            <p>
                <label>Topic <select class="lp-topic"></select></label> &nbsp;&nbsp;
                <label>Exercise type <select class="lp-type"></select></label><br><br><hr>
            </p>
            <div class="lp-empty" role="status" hidden></div>
            <div class="lp-exercise">
                <p>
                    <span class="icon lp-listen" role="button" tabindex="0">${g_icons.listen} <b>listen</b></span><br><br>
                    <span class="icon lp-next" role="button" tabindex="0">${g_icons.next} next</span><br><br>
                    <span class="icon lp-help" role="button" tabindex="0">${g_icons.help} help</span>
                </p>
                <div class="lp-solution" hidden></div>
                <p>Word or phrase</p>
                <div class="editor-container" style="display:flex; flex-direction:row; align-items:center; gap:8px;">
                    <span class="icon lp-mic-short" role="button" tabindex="0" style="flex:none;" title="Say a word or phrase" aria-label="Say a word or phrase">${g_icons.mic}</span>
                    <textarea class="editor_symbol font-HYWenHei lp-short" style="flex:1; min-width:0;" rows="1" lang="en" spellcheck="true" aria-label="Word or phrase"></textarea>
                </div>
                <p>Full sentence</p>
                <div class="editor-container" style="display:flex; flex-direction:row; align-items:center; gap:8px;">
                    <span class="icon lp-mic-full" role="button" tabindex="0" style="flex:none;" title="Say the full sentence" aria-label="Say the full sentence">${g_icons.mic}</span>
                    <textarea class="editor_symbol font-HYWenHei lp-full" style="flex:1; min-width:0;" rows="2" lang="en" spellcheck="true" aria-label="Full sentence"></textarea>
                </div>
                <p>
                    <button type="button" class="lp-check">Check</button>
                    <span class="lp-status" role="status" aria-live="polite"></span>
                </p>
            </div>`;
        const select = name => this.#container.querySelector('.lp-' + name);
        for (const name of ['topic', 'type', 'empty', 'exercise', 'listen', 'help', 'next',
            'short', 'full', 'mic-short', 'mic-full', 'check', 'status', 'solution']) {
            this.#ui[name] = select(name);
        }

        for (const topic of this.#topics) {
            this.#ui.topic.add(new Option(topic, topic));
        }
        for (const [value, label] of Object.entries(PracticeListening.types)) {
            this.#ui.type.add(new Option(label, value));
        }
        for (const name of ['topic', 'type']) {
            this.#ui[name].addEventListener('change', () => this.#changeSelection());
        }
        this.#ui.listen.addEventListener('click', () => this.#listen());
        this.#ui.next.addEventListener('click', () => this.#next());
        this.#ui.help.addEventListener('click', () => this.#help());
        this.#ui.check.addEventListener('click', () => this.#check(true));
        for (const name of ['listen', 'next', 'help', 'mic-short', 'mic-full']) {
            const icon = this.#ui[name];
            icon.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!icon.disabled) icon.click();
                }
            });
        }

        for (const name of ['short', 'full']) {
            const field = this.#ui[name];
            this.#ui['mic-' + name].addEventListener('click', () => this.#micOn(name));
            field.addEventListener('input', () => {
                field.classList.remove('on', 'error');
                const skills = this.#skillsForToday();
                if (skills) delete skills.speech[name];
                this.#check(false);
            });
            field.addEventListener('keydown', event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                    event.preventDefault();
                    this.#check(true);
                }
            });
        }
        this.#updateMics();
    }

    #shuffle(items) {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }

    #pool() {
        const topic = this.#ui.topic.value;
        const type = this.#ui.type.value;
        const rows = Object.hasOwn(this.#exercises, topic) ? this.#exercises[topic] : [];
        return rows.filter(row => row[0] === type);
    }

    #changeSelection() {
        this.#current = null;
        this.#queue = this.#shuffle(this.#pool());
        this.#next();
    }

    #next() {
        this.#stopPlayback();
        this.#stopMic();
        this.#round++;
        if (!this.#queue.length) {
            this.#queue = this.#shuffle(this.#pool());
            if (this.#queue.length > 1 && this.#queue[0] === this.#current) {
                this.#queue.push(this.#queue.shift());
            }
        }
        this.#current = this.#queue.shift() ?? null;
        const available = !!this.#current;
        this.#ui.exercise.hidden = !available;
        this.#ui.empty.hidden = available;
        this.#ui.empty.textContent = available ? '' : 'No exercises in this topic yet.';
        this.#ui.status.textContent = '';
        this.#ui.solution.hidden = true;
        this.#ui.solution.replaceChildren();
        for (const name of ['short', 'full']) {
            this.#ui[name].value = '';
            this.#ui[name].classList.remove('on', 'error');
        }
        this.#skills = null;
        this.#skillsForToday();
        this.#updateMics();
    }

    #normalize(text) {
        return g_textNormalize(text)
            .replace(/[,;:"“”]/g, ' ')
            .replace(/\s+/g, ' ').trim();
    }

    #fullAnswers() {
        const [type, start, end, answers, extra = []] = this.#current;
        if (type === 'riddle') return extra;
        return [...answers.map(answer =>
            [start, answer, end].filter(Boolean).join(' ')
                .replace(/\s+([.,!?;:])/g, '$1')
        ), ...extra];
    }

    #matches(name, value) {
        if (!this.#current || !value.trim()) return false;
        const [type, , , answers] = this.#current;
        const options = name === 'short' ? answers : this.#fullAnswers();
        const norm = text => this.#normalize(text);
        // Article omission is accepted only for short riddle answers.
        const canonical = text => name === 'short' && type === 'riddle'
            ? norm(text).replace(/^(?:a|an|the)\s+/, '')
            : norm(text);
        const normalized = canonical(value);
        return normalized !== '' && options.some(answer => canonical(answer) === normalized);
    }

    #skillsForToday() {
        if (!this.#current || (typeof LanguageSkills === 'undefined' && typeof DailyActivity === 'undefined')) return null;
        const date = typeof LanguageSkills !== 'undefined' ? LanguageSkills.today() : DailyActivity.today();
        if (!this.#skills || this.#skills.date !== date) {
            this.#skills = {
                id: crypto.randomUUID(),
                date,
                heard: false,
                helped: !this.#ui.solution.hidden,
                speech: {},
                accepted: false,
                used: 0
            };
        }
        return this.#skills;
    }

    #recordSkills(correct, spokenCorrect) {
        if (!correct) return;
        const skills = this.#skillsForToday();
        if (!skills) return;
        // A fully heard and independently correct answer is one daily activity.
        // Mark accepted before any event dispatch; neither field nor Check can count it twice.
        const independentListening = !skills.accepted && skills.heard && !skills.helped;
        skills.accepted = true;
        if (independentListening && typeof DailyActivity !== 'undefined') {
            DailyActivity.addListening();
        }
        if (typeof LanguageSkills === 'undefined') return;
        const {listening, speaking} = LanguageSkills.bits;
        if (independentListening) skills.used |= listening;
        if (spokenCorrect) skills.used |= speaking;
        LanguageSkills.record({
            id: skills.id,
            eligible: listening | speaking,
            used: skills.used
        }, skills.date);
    }

    #check(markWrong) {
        if (!this.#current) return;
        let correct = false;
        let attempted = false;
        let spokenCorrect = false;
        const skills = this.#skillsForToday();
        for (const name of ['short', 'full']) {
            const field = this.#ui[name];
            const filled = field.value.trim() !== '';
            const matched = filled && this.#matches(name, field.value);
            attempted ||= filled;
            correct ||= matched;
            spokenCorrect ||= matched && skills?.speech[name] === field.value;
            field.classList.toggle('on', matched);
            field.classList.toggle('error', markWrong && filled && !matched);
        }
        this.#ui.status.textContent = correct ? 'Correct!' :
            markWrong ? (attempted ? 'Try again.' : 'Enter an answer in either field.') : '';
        this.#recordSkills(correct, spokenCorrect);
    }

    #help() {
        if (!this.#current) return;
        const skills = this.#skillsForToday();
        if (skills) skills.helped = true;
        const [type, start, end, answers] = this.#current;
        const solution = this.#ui.solution;
        solution.replaceChildren();
        const add = (label, text) => {
            const p = document.createElement('p');
            const strong = document.createElement('strong');
            strong.textContent = label;
            p.append(strong, document.createTextNode(text));
            solution.append(p);
        };
        add('Heard: ', type === 'missing' ? start + ' […] ' + end :
            type === 'complete' ? start + ' …' : start);
        const addList = (label, items) => {
            const title = document.createElement('strong');
            title.textContent = label;
            const list = document.createElement('ul');
            for (const item of items) {
                const li = document.createElement('li');
                li.textContent = item;
                list.append(li);
            }
            solution.append(title, list);
        };
        addList('Possible answers:', answers);
        const full = this.#fullAnswers();
        if (full.length) addList('Full sentence:', full);
        solution.hidden = false;
    }

    #updateMics() {
        if (!this.#ui['mic-short']) return;
        for (const name of ['short', 'full']) {
            const button = this.#ui['mic-' + name];
            button.disabled = !this.#voice || !this.#current ||
                (this.#recording && this.#mic?.name !== name);
            button.setAttribute('aria-disabled', String(button.disabled));
            button.tabIndex = button.disabled ? -1 : 0;
            if (!this.#voice) button.title = 'Speech recognition is not available in this browser';
        }
    }

    #micOn(name) {
        if (!this.#voice || !this.#current || this.#ui['mic-' + name].disabled) return;
        this.#stopPlayback();
        if (this.#recording) {
            if (this.#mic?.name === name) {
                this.#voice.stopMic(this.#mic.button);
            }
            return;
        }
        const button = this.#ui['mic-' + name];
        const id = `${this.#round}:${++this.#serial}:${name}`;
        this.#mic = {name, button, id};
        this.#recording = true;
        this.#updateMics();
        try { this.#voice.micOn(button, id); }
        catch (error) {
            this.#recordingEnded();
            this.#ui.status.textContent = 'Microphone could not start.';
            console.error(error);
        }
    }

    #stopMic() {
        if (!this.#mic) return;
        const mic = this.#mic;
        this.#mic = null; // Ignore results from the cancelled question.
        try {
            if (EditorVoice.activeMicEl === mic.button && this.#recording) {
                this.#recognizer.abort();
            } else {
                this.#voice.stopMic(mic.button);
            }
        } catch { this.#recordingEnded(); }
        mic.button.style.backgroundColor = '';
        this.#updateMics();
    }

    #recordingEnded() {
        if (this.#voice && [this.#ui['mic-short'], this.#ui['mic-full']].includes(EditorVoice.activeMicEl)) {
            EditorVoice.speechStart = false;
            EditorVoice.activeMicEl.style.backgroundColor = '';
        }
        if (this.#mic) this.#mic.button.style.backgroundColor = '';
        this.#recording = false;
        this.#mic = null;
        this.#updateMics();
    }

    #recognition(result, id) {
        if (!this.#mic || id !== this.#mic.id || typeof result !== 'string') return;
        this.#ui[this.#mic.name].value = result;
        const skills = this.#skillsForToday();
        if (skills) skills.speech[this.#mic.name] = result;
        this.#check(true);
    }

    #stopPlayback() {
        this.#playToken++;
        if (this.#timer !== null) clearTimeout(this.#timer);
        this.#timer = null;
        if (this.#oscillator) {
            try { this.#oscillator.stop(); } catch {}
            this.#oscillator = null;
        }
        if (this.#playing) window.speechSynthesis?.cancel();
        this.#playing = false;
        this.#utterance = null;
        if (this.#ui.listen) this.#ui.listen.setAttribute('aria-pressed', 'false');
    }

    #listen() {
        if (!this.#current) return;
        this.#stopMic();
        this.#stopPlayback();
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
            this.#ui.status.textContent = 'Audio playback is not available in this browser.';
            return;
        }
        const [type, start, end] = this.#current;
        const token = this.#playToken;
        const skills = this.#skillsForToday();
        this.#playing = true;
        this.#ui.listen.setAttribute('aria-pressed', 'true');
        this.#ui.status.textContent = '';
        if (type === 'missing') {
            // Resume on the user's actual click, before asynchronous speech callbacks.
            try {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    this.#toneContext ??= new AudioContext();
                    if (this.#toneContext.state === 'suspended') this.#toneContext.resume().catch(() => {});
                }
            } catch {}
        }
        const finish = () => {
            if (token !== this.#playToken) return;
            if (skills && skills === this.#skills && skills.date === (typeof LanguageSkills !== 'undefined' ? LanguageSkills.today() : DailyActivity.today()) && !skills.helped) {
                skills.heard = true;
            }
            this.#playing = false;
            this.#utterance = null;
            this.#ui.listen.setAttribute('aria-pressed', 'false');
        };
        this.#speak(start, token, () => {
            if (type !== 'missing') { finish(); return; }
            this.#gap(token, () => {
                if (end) this.#speak(end, token, finish);
                else finish();
            });
        });
    }

    #speak(text, token, done) {
        if (token !== this.#playToken) return;
        if (!text.trim()) { done(); return; }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        const voices = window.speechSynthesis.getVoices();
        utterance.voice = voices.find(voice => voice.lang === 'en-US') ??
            voices.find(voice => voice.lang.startsWith('en-')) ?? null;
        utterance.onend = () => { if (token === this.#playToken) done(); };
        utterance.onerror = () => {
            if (token !== this.#playToken) return;
            this.#stopPlayback();
            this.#ui.status.textContent = 'Audio playback failed. Try again.';
        };
        this.#utterance = utterance;
        window.speechSynthesis.speak(utterance);
    }

    #gap(token, done) {
        if (token !== this.#playToken) return;
        try {
            if (this.#toneContext?.state === 'running') {
                const ctx = this.#toneContext;
                const oscillator = ctx.createOscillator();
                const gain = ctx.createGain();
                oscillator.frequency.value = 650;
                gain.gain.value = 0.045;
                oscillator.connect(gain);
                gain.connect(ctx.destination);
                oscillator.start();
                oscillator.stop(ctx.currentTime + 0.18);
                this.#oscillator = oscillator;
                oscillator.onended = () => {
                    oscillator.disconnect();
                    gain.disconnect();
                    if (this.#oscillator === oscillator) this.#oscillator = null;
                };
            }
        } catch {}
        // A short pause remains even if the device cannot play the tone.
        this.#timer = setTimeout(() => {
            this.#timer = null;
            if (token === this.#playToken) done();
        }, 500);
    }
}