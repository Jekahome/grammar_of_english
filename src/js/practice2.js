'use strict';

class Practice2 {
    #editor_voice = null;
    #completed = new Set();
    #statisticsCallback = null;
    #elProgressBar = null;
    #elProgressText = null;
    #validationVersion = 0;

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
        const icon_next = '<svg fill="#000000" version="1.1" id="Capa_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="16px" height="16px" viewBox="0 0 220.682 220.682" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <polygon points="92.695,38.924 164.113,110.341 92.695,181.758 120.979,210.043 220.682,110.341 120.979,10.639 "/> <polygon points="28.284,210.043 127.986,110.341 28.284,10.639 0,38.924 71.417,110.341 0,181.758 "/></g></g></svg>';
        const icon_mic = '<svg fill="#000000" height="16px" width="16px" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <g> <path d="M275.333,47.36c-9.892,13.171-16.809,28.133-20.491,43.971L397.031,233.52c15.834-3.686,30.791-10.614,43.958-20.503 L275.333,47.36z"/> </g> </g> <g> <g> <path d="M245.828,130.001L39.935,351.282l38.815,38.815c-18.243,21.376-21.458,35.552-24.34,48.289 c-2.975,13.143-5.545,24.493-30.822,49.771L47.429,512c32.17-32.17,36.258-50.232,39.866-66.168 c2.247-9.924,4.127-18.212,15.358-31.83l34.416,34.416l221.283-205.893L245.828,130.001z M213.806,302.997l-28.451-28.451 l23.841-23.841l28.451,28.451L213.806,302.997z"/> </g> </g> <g> <g> <path d="M453.753,34.598c-42.089-42.09-108.255-45.773-154.569-11.069l165.649,165.649c15.299-20.354,23.58-44.993,23.578-70.908 C488.412,86.663,476.103,56.947,453.753,34.598z"/></g> </g> </g></svg>';
        const icon_help ='<svg width="16px" height="16px" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="none" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g fill="#000000"> <path fill-rule="evenodd" d="M8.197 4.523a1.532 1.532 0 00-1.051.196c-.318.19-.563.49-.687.85a.75.75 0 01-1.418-.49c.239-.69.71-1.274 1.335-1.648a3.032 3.032 0 012.079-.386 3.057 3.057 0 011.829 1.065 3.13 3.13 0 01.716 2c0 .487-.092.905-.275 1.266-.182.36-.431.62-.679.817-.194.156-.41.291-.581.398l-.096.06a2.507 2.507 0 00-.452.34.643.643 0 00-.172.292.75.75 0 01-1.499-.033c0-.163.035-.324.086-.479.08-.243.232-.543.515-.832.239-.243.505-.419.72-.554.044-.029.086-.056.126-.08.169-.106.296-.186.415-.282a.976.976 0 00.279-.323c.059-.117.113-.296.113-.59v-.002a1.63 1.63 0 00-.372-1.041c-.24-.29-.57-.481-.931-.544z" clip-rule="evenodd"/> <path d="M8 11a1 1 0 100 2h.007a1 1 0 100-2H8z"/> <path fill-rule="evenodd" d="M0 8a8 8 0 1116 0A8 8 0 010 8zm8-6.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" clip-rule="evenodd"/> </g> </g></svg>';
      
        let control = `
            <span class="icon play-btn" data-action="play"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" data-d-component="icon" style="color: var(--color-text-secondary); font-size: 16px;"><path d="M4 15.8333V17.1667C4 18.4553 5.04467 19.5 6.33333 19.5C6.70152 19.5 7 19.2015 7 18.8333V14.1667C7 13.7985 6.70152 13.5 6.33333 13.5C5.04467 13.5 4 14.5447 4 15.8333ZM2 12.5C2 6.97715 6.47715 2.5 12 2.5C17.5228 2.5 22 6.97715 22 12.5V17.1667C22 19.5599 20.0599 21.5 17.6667 21.5C16.1939 21.5 15 20.3061 15 18.8333V14.1667C15 12.6939 16.1939 11.5 17.6667 11.5C18.523 11.5 19.3214 11.7484 19.9936 12.1771C19.8242 7.90854 16.3101 4.5 12 4.5C7.68986 4.5 4.17583 7.90854 4.0064 12.1771C4.6786 11.7484 5.47696 11.5 6.33333 11.5C7.80609 11.5 9 12.6939 9 14.1667V18.8333C9 20.3061 7.80609 21.5 6.33333 21.5C3.9401 21.5 2 19.5599 2 17.1667V12.5ZM20 15.8333C20 14.5447 18.9553 13.5 17.6667 13.5C17.2985 13.5 17 13.7985 17 14.1667V18.8333C17 19.2015 17.2985 19.5 17.6667 19.5C18.9553 19.5 20 18.4553 20 17.1667V15.8333Z" fill="currentColor"></path></svg>
             listen </span><br><br>

            <span class="icon help-btn" data-action="help">${icon_help} help</span>

            <span id="make-help-${this.el_make_control.id}">${this.getTask()}</span>

            <span class="text-span" id="clue-medium-${this.el_make_control.id}">${this.getClue()}</span><br><br>

            <span class="icon next-btn" data-action="next">${icon_next} next </span><br><br>

            <span class="icon mic-btn" id="mic-${this.el_make_control.id}" data-action="mic">${icon_mic} say </span><br><br>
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