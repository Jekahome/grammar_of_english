'use strict';

class Practice2 {
    #editor_voice = null;
    #completed = new Set();
    #statisticsCallback = null;
    #elProgressBar = null;
    #elProgressText = null;
    #validationVersion = 0;
    #skills = null;

    el_make_control = null;
    el_make_input = null;
    el_make_result = null;
    el_make_help = null;
    el_make_clue = null;
    el_make_mic = null;
    el_input = null;
    el_result_list = null;

    current_index_sentence = 0;
    parts_of_sentences = [];

    recognition_timer = null;
    input_timer = null;
    user_rules_callback = null;

    constructor({
        el_control,
        el_input,
        el_result,
        parts_of_sentences,
        user_rules_callback
    }) {
        this.el_make_control = el_control;
        this.el_make_input = el_input;
        this.el_make_result = el_result;
        this.parts_of_sentences = parts_of_sentences;
        this.user_rules_callback = user_rules_callback;

        this.current_index_sentence = 0;
        this.recognition_timer = null;
        this.input_timer = null;

        this.#editor_voice = new EditorVoice({
            callback: (result) => this.recognition(result)
        });

        if (this.parts_of_sentences.length === 0) {
            return;
        }

        this.buildInterface();
        this.updateProgress();
    }

    speak(sentence) {
        this.#editor_voice.speak(sentence);
    }

    showClue() {
        showClue(`clue-medium-${this.el_make_control.id}`);
    }

    buildInterface() {
        
        let control = `
            <span class="icon play-btn" data-action="play"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" data-d-component="icon" style="color: var(--color-text-secondary); font-size: 16px;"><path d="M4 15.8333V17.1667C4 18.4553 5.04467 19.5 6.33333 19.5C6.70152 19.5 7 19.2015 7 18.8333V14.1667C7 13.7985 6.70152 13.5 6.33333 13.5C5.04467 13.5 4 14.5447 4 15.8333ZM2 12.5C2 6.97715 6.47715 2.5 12 2.5C17.5228 2.5 22 6.97715 22 12.5V17.1667C22 19.5599 20.0599 21.5 17.6667 21.5C16.1939 21.5 15 20.3061 15 18.8333V14.1667C15 12.6939 16.1939 11.5 17.6667 11.5C18.523 11.5 19.3214 11.7484 19.9936 12.1771C19.8242 7.90854 16.3101 4.5 12 4.5C7.68986 4.5 4.17583 7.90854 4.0064 12.1771C4.6786 11.7484 5.47696 11.5 6.33333 11.5C7.80609 11.5 9 12.6939 9 14.1667V18.8333C9 20.3061 7.80609 21.5 6.33333 21.5C3.9401 21.5 2 19.5599 2 17.1667V12.5ZM20 15.8333C20 14.5447 18.9553 13.5 17.6667 13.5C17.2985 13.5 17 13.7985 17 14.1667V18.8333C17 19.2015 17.2985 19.5 17.6667 19.5C18.9553 19.5 20 18.4553 20 17.1667V15.8333Z" fill="currentColor"></path></svg>
             listen </span><br><br>

            <span class="icon help-btn" data-action="help">${g_icons.help} help</span>

            <span id="make-help-${this.el_make_control.id}">${this.getTask()}</span>

            <span class="text-span" id="clue-medium-${this.el_make_control.id}">${this.getClue()}</span><br><br>

            <span class="icon next-btn" data-action="next">${g_icons.next} next </span><br><br>

            <span class="icon mic-btn" id="mic-${this.el_make_control.id}" data-action="mic">${g_icons.mic} say </span><br><br>
        `;

        this.el_make_control.innerHTML = `<p>${control}</p>`;

        this.el_make_control.onclick = (e) => {
            const target = e.target.closest('.icon');
            if (!target) return;

            const action = target.dataset.action;

            if (action === 'play') this.playSentence();
            if (action === 'help') this.showClue();
            if (action === 'next') this.nextSentence();
            if (action === 'mic') this.micOn();
        };

        // Textarea
        this.el_input = document.createElement('textarea');
        this.el_input.id = `input_${this.el_make_input.id}`;
        this.el_input.className = 'grammar-input font-HYWenHei';
        this.el_input.rows = 2;
        this.el_input.cols = 80;

        this.el_make_input.appendChild(this.el_input);

        // Progress bar
        const progressContainer = document.createElement('div');
        progressContainer.className = 'practice-progress';

        const progressTrack = document.createElement('div');
        progressTrack.className = 'practice-progress-track';

        this.#elProgressBar = document.createElement('div');
        this.#elProgressBar.className = 'practice-progress-bar';

        this.#elProgressText = document.createElement('div');
        this.#elProgressText.className = 'practice-progress-text';

        progressTrack.appendChild(this.#elProgressBar);
        progressContainer.appendChild(progressTrack);
        progressContainer.appendChild(this.#elProgressText);

        this.el_make_input.appendChild(progressContainer);

        // Grammar validation results
        this.el_result_list = document.createElement('ul');
        this.el_result_list.id = `result_${this.el_make_result.id}`;
        this.el_result_list.className = 'grammar-error-list';

        this.el_make_result.appendChild(this.el_result_list);

        this.el_make_help = document.getElementById(
            `make-help-${this.el_make_control.id}`
        );

        this.el_make_clue = document.getElementById(
            `clue-medium-${this.el_make_control.id}`
        );

        this.el_make_mic = document.getElementById(
            `mic-${this.el_make_control.id}`
        );

        this.bindInput();
        this.#beginSkills();
    }

    #beginSkills() {
        this.#skills = LanguageSkills.begin({field: this.el_input,
            prompt: () => LanguageSkills.visible(this.el_make_help) || LanguageSkills.visible(this.el_make_clue)});
    }

    getTask() {
        return `(${this.parts_of_sentences[this.current_index_sentence][0].join(", ")})`;
    }

    getClue() {
        return this.parts_of_sentences[this.current_index_sentence][1];
    }

    playSentence() {
        this.speak(this.getTask());
    }

    nextSentence() {
        const nextIndex = this.getNextExerciseIndex();

        if (nextIndex === -1) {
            return;
        }

        // Cancel pending validation and recognition.
        this.cancelPendingChecks();

        this.current_index_sentence = nextIndex;

        // Clear previous answer.
        this.el_input.value = '';

        this.el_result_list.classList.remove('success-result');
        this.el_result_list.innerHTML = '';

        // Display next unfinished exercise.
        this.el_make_help.innerHTML = this.getTask();
        this.el_make_clue.innerHTML = this.getClue();
        this.#beginSkills();

        this.el_input.focus();
    }

    cancelPendingChecks() {
        this.#validationVersion += 1;

        if (this.input_timer) {
            clearTimeout(this.input_timer);
            this.input_timer = null;
        }

        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
            this.recognition_timer = null;
        }
    }

    micOn() {
        this.cancelPendingChecks();

        this.el_result_list.classList.remove('success-result');
        this.el_result_list.innerHTML = '';

        this.#editor_voice.micOn(this.el_make_mic);
    }

    capitalize(s) {
        return s ? s[0].toUpperCase() + s.slice(1) : s;
    }

    recognition(recognition) {
        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }

        const exerciseIndex = this.current_index_sentence;

        this.recognition_timer = setTimeout(() => {
            this.recognition_timer = null;

            if (exerciseIndex !== this.current_index_sentence) {
                return;
            }

            const text = this.capitalize(recognition.trim());

            if (!text) {
                return;
            }

            this.el_input.value = /[.!?]$/.test(text)
                ? text
                : text + '.';

            LanguageSkills.markSpeech(this.el_input);
            this.el_input.dispatchEvent(new Event('input'));
        }, 500);
    }

    localCheckRules(result_sentence) {
        const arr_words =
            this.parts_of_sentences[this.current_index_sentence][0];

        const normalizedInput = result_sentence
            .toLowerCase()
            .replace(/[.,!?;:]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        const allWordsPresent = arr_words.every(target => {
            const normalizedTarget = target
                .toLowerCase()
                .replace(/[.,!?;:]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            // Check complete words and phrases.
            return ` ${normalizedInput} `.includes(
                ` ${normalizedTarget} `
            );
        });

        return allWordsPresent;
    }

    bindInput() {
        this.el_input.addEventListener('input', () => {
            this.cancelPendingChecks();

            this.el_result_list.classList.remove('success-result');
            this.el_result_list.innerHTML = '';

            const text = this.capitalize(
                this.el_input.value.trim()
            );

            if (text === "") {
                return;
            }

            const version = this.#validationVersion;
            const exerciseIndex = this.current_index_sentence;

            // Wait until the user finishes typing.
            const delay = /[.!?]$/.test(text) ? 1000 : 2000;

            this.input_timer = setTimeout(async () => {
                this.input_timer = null;

                if (!this.localCheckRules(text)) {
                    this.el_result_list.innerHTML =
                        '<li>Words from the task are missing!</li>';

                    return;
                }

                try {
                    const result =
                        await window.grammarChecker.checkGrammar(text);

                    // Ignore outdated grammar validation results.
                    if (
                        version !== this.#validationVersion ||
                        exerciseIndex !== this.current_index_sentence
                    ) {
                        return;
                    }

                    this.checkUserRules(text, result);

                } catch (error) {
                    if (
                        version !== this.#validationVersion ||
                        exerciseIndex !== this.current_index_sentence
                    ) {
                        return;
                    }

                    console.error('Grammar check error:', error);

                    this.el_result_list.innerHTML =
                        '<li>Grammar check failed. Please try again.</li>';
                }
            }, delay);
        });
    }

    checkUserRules(input, result = []) {
        this.el_result_list.classList.remove('success-result');
        this.el_result_list.innerHTML = '';

        // External grammar errors.
        if (result.length !== 0) {
            result.forEach(obj => {
                const item = document.createElement('LI');
                item.textContent = obj.msg;
                this.el_result_list.appendChild(item);
            });

            return;
        }

        // Lesson-specific grammar rules.
        const result_user_rules = this.user_rules_callback(input);

        if (!Array.isArray(result_user_rules)) {
            this.el_result_list.innerHTML =
                '<li>Grammar rules are not available.</li>';

            return;
        }

        if (result_user_rules.length !== 0) {
            result_user_rules.forEach(obj => {
                const item = document.createElement('LI');
                item.textContent = obj.msg;
                this.el_result_list.appendChild(item);
            });

            return;
        }

        // All checks passed.
        this.el_result_list.innerHTML = '<li>Successfully</li>';
        this.el_result_list.classList.add('success-result');

        this.checkProgress(true);
    }

    checkProgress(result) {
        if (!result || this.current_index_sentence < 0) {
            return;
        }

        if (this.#completed.has(this.current_index_sentence)) {
            return;
        }

        this.#completed.add(this.current_index_sentence);

        if (typeof DailyActivity !== "undefined") {
            DailyActivity.addGrammar();
            this.#skills?.complete();
        }

        this.updateProgress();
    }

    updateProgress() {
        const total = this.parts_of_sentences.length;
        const completed = this.#completed.size;

        const percent = total > 0
            ? Math.floor(completed / total * 100)
            : 0;

        if (this.#elProgressBar) {
            this.#elProgressBar.style.width = `${percent}%`;
        }

        if (this.#elProgressText) {
            this.#elProgressText.textContent =
                `${percent}% (${completed}/${total})`;
        }

        this.#statisticsCallback?.();
    }

    isCompleted() {
        return this.#completed.size ===
            this.parts_of_sentences.length;
    }

    getNextExerciseIndex() {
        const total = this.parts_of_sentences.length;

        if (total === 0 || this.isCompleted()) {
            return -1;
        }

        let index = this.current_index_sentence;

        // Find the next unfinished exercise.
        for (let i = 0; i < total; i++) {
            index = (index + 1) % total;

            if (!this.#completed.has(index)) {
                return index;
            }
        }

        return -1;
    }

    attachStatistics(callback) {
        this.#statisticsCallback = callback;
    }

    getStatistics() {
        const total = this.parts_of_sentences.length;
        const completed = this.#completed.size;

        return {
            total,
            completed,
            percent: total > 0
                ? Math.floor(completed / total * 100)
                : 0
        };
    }
}