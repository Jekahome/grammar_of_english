'use strict';

class PracticeIrregularVerbs {
    #el_listen_and_write = null;
    #el_exercise_control = null;
    #editor_voice = null;
    #editor_symbol = null;
    #record = null;
    #index_listen_and_write = -1;
    #exercises_listen_and_write = [];
    #answer = '';
    recognition_timer = null;
    #completed = new Set();
    #statisticsCallback = null;
    #show_word_puzzle = false;

    constructor({
        el_listen_and_write,
        el_exercise_control,
        exercises_listen_and_write = [],
        editor_symbol
    }) {
        this.#el_listen_and_write = el_listen_and_write;
        this.#el_exercise_control = el_exercise_control;
        this.#exercises_listen_and_write = exercises_listen_and_write;

        this.#editor_voice = new EditorVoice({
            callback: (result, id) => this.recognition(result, id)
        });

        this.#editor_symbol = editor_symbol;
        this.#editor_symbol.createListenAndWrite(
            this.#el_listen_and_write
        );

        this.#editor_symbol.attachCallback((result) => {
            this.checkProgress(result);
        });

        this.updateProgress();

        this.recognition_timer = null;
    }

    recognition(recognition, id = null) {
        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }

        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition);
            this.recognition_timer = null;
        }, 500);
    }

    speak(sentence) {
        this.#editor_voice.speak(sentence);
    }

    micOn(micEl, id) {
        this.#record.start();
        this.#editor_voice.micOn(micEl, id);
    }

    setRecognition(recognition) {
        this.#editor_symbol.setRecognition(recognition);
    }

    shuffleWords(sentence) {
        const words = sentence
            .toLowerCase()
            .replace(/[.,!?;:…()"“”]/g, '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        // Fisher-Yates shuffle
        for (let i = words.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [words[i], words[j]] = [words[j], words[i]];
        }

        return words.join(' / ');
    }

    genExercisesListenAndWrite() {
        const nextIndex = this.getNextExerciseIndex();

        if (nextIndex === -1) {
            return;
        }

        // Release the previous audio recording.
        if (this.#record) {
            this.#record.destroy();
            this.#record = null;
        }

        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
            this.recognition_timer = null;
        }

        this.#index_listen_and_write = nextIndex;

        let example = this.#exercises_listen_and_write[
            this.#index_listen_and_write
        ];

        // Randomly select V1 or V2.
        const randomIndex = Math.floor(Math.random() * 2);

        // ["write", "писать",
        //     ["I write", "Я пишу"],
        //     ["I wrote", "Я писал"]
        // ]

        let test1 = [];
        let test2 = [];

        if (randomIndex == 0) {
            test1 = example[2];
            test2 = example[3];
        } else {
            test1 = example[3];
            test2 = example[2];
        }

        this.#answer = this.textNormalize(test2[0]);
 
        let control = `
            <label>
                <input type="checkbox"
                    class="word-puzzle-checkbox"
                    ${this.#show_word_puzzle ? 'checked' : ''}>
                Word puzzle
            </label><br><br>

            <span class="icon play-btn-${this.#el_exercise_control.id}">
                <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" data-d-component="icon" style="color: var(--color-text-secondary); font-size: 16px;"><path d="M4 15.8333V17.1667C4 18.4553 5.04467 19.5 6.33333 19.5C6.70152 19.5 7 19.2015 7 18.8333V14.1667C7 13.7985 6.70152 13.5 6.33333 13.5C5.04467 13.5 4 14.5447 4 15.8333ZM2 12.5C2 6.97715 6.47715 2.5 12 2.5C17.5228 2.5 22 6.97715 22 12.5V17.1667C22 19.5599 20.0599 21.5 17.6667 21.5C16.1939 21.5 15 20.3061 15 18.8333V14.1667C15 12.6939 16.1939 11.5 17.6667 11.5C18.523 11.5 19.3214 11.7484 19.9936 12.1771C19.8242 7.90854 16.3101 4.5 12 4.5C7.68986 4.5 4.17583 7.90854 4.0064 12.1771C4.6786 11.7484 5.47696 11.5 6.33333 11.5C7.80609 11.5 9 12.6939 9 14.1667V18.8333C9 20.3061 7.80609 21.5 6.33333 21.5C3.9401 21.5 2 19.5599 2 17.1667V12.5ZM20 15.8333C20 14.5447 18.9553 13.5 17.6667 13.5C17.2985 13.5 17 13.7985 17 14.1667V18.8333C17 19.2015 17.2985 19.5 17.6667 19.5C18.9553 19.5 20 18.4553 20 17.1667V15.8333Z" fill="currentColor"></path></svg>
                 listen
            </span><br><br>

            <span class="icon help-btn-${this.#el_exercise_control.id}">
                ${g_icons.help} help
            </span>
            (<i>${test1[0]} - ${test1[1]}</i>)

            <br><br>

            <i>${test2[1]}</i> - ...

            <span class="word-puzzle"
                ${this.#show_word_puzzle ? '' : 'hidden'}>
            </span>

            <span class="text-span"
                id="clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}">
                ${test2[0]}
            </span><br><br>

            <span class="icon next-btn-${this.#el_exercise_control.id}">
                ${g_icons.next} next
            </span><br><br>

            <span class="icon mic-btn-${this.#el_exercise_control.id}">
                ${g_icons.mic} say
            </span><br><br>

            <audio
                id="recorded-audio-${this.#el_exercise_control.id}"
                controls
                style="display:none; width:100%;">
            </audio>
        `;

        this.#el_exercise_control.innerHTML = `<p>${control}</p>`;

        // Word puzzle
        const puzzleCheckbox = this.#el_exercise_control.querySelector(
            '.word-puzzle-checkbox'
        );

        const wordPuzzle = this.#el_exercise_control.querySelector(
            '.word-puzzle'
        );

        wordPuzzle.textContent = this.shuffleWords(test2[0]);

        puzzleCheckbox.addEventListener('change', (e) => {
            this.#show_word_puzzle = e.target.checked;
            wordPuzzle.hidden = !this.#show_word_puzzle;
        });

        // Audio recording
        const audio = this.#el_exercise_control.querySelector(
            `#recorded-audio-${this.#el_exercise_control.id}`
        );

        this.#record = new Record(audio);

        // Listen
        this.#el_exercise_control.querySelector(
            `.play-btn-${this.#el_exercise_control.id}`
        ).addEventListener('click', () => {
            this.playSentence(test1[0]);
        });

        // Help
        this.#el_exercise_control.querySelector(
            `.help-btn-${this.#el_exercise_control.id}`
        ).addEventListener('click', () => {
            showClue(
                `clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`
            );
        });

        // Next
        this.#el_exercise_control.querySelector(
            `.next-btn-${this.#el_exercise_control.id}`
        ).addEventListener('click', () => {
            this.nextSentence();
        });

        // Microphone
        this.#el_exercise_control.querySelector(
            `.mic-btn-${this.#el_exercise_control.id}`
        ).addEventListener('click', (e) => {
            this.micOn(e.currentTarget);
        });
    }

    playSentence(sentence) {
        this.speak(sentence);
    }

    textNormalize(input) {
        return textNormalize(input);
    }

    nextSentence() {
        if (this.isCompleted()) {
            return;
        }

        this.#editor_symbol.clearEditor();
        this.genExercisesListenAndWrite();
    }

    getAnswer() {
        return this.#answer;
    }

    checkProgress(result) {
        if (!result || this.#index_listen_and_write < 0) {
            return;
        }

        if (this.#completed.has(this.#index_listen_and_write)) {
            return;
        }

        this.#completed.add(this.#index_listen_and_write);
        this.updateProgress();
    }

    updateProgress() {
        this.#editor_symbol.setProgress(
            this.#completed.size,
            this.#exercises_listen_and_write.length
        );

        this.#statisticsCallback?.();
    }

    isCompleted() {
        return this.#completed.size ===
            this.#exercises_listen_and_write.length;
    }

    getNextExerciseIndex() {
        const total = this.#exercises_listen_and_write.length;

        if (total === 0 || this.isCompleted()) {
            return -1;
        }

        let index = this.#index_listen_and_write;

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
        const total = this.#exercises_listen_and_write.length;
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