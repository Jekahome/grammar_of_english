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

        const icon_next = '<svg fill="#000000" version="1.1" id="Capa_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="16px" height="16px" viewBox="0 0 220.682 220.682" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <polygon points="92.695,38.924 164.113,110.341 92.695,181.758 120.979,210.043 220.682,110.341 120.979,10.639 "/> <polygon points="28.284,210.043 127.986,110.341 28.284,10.639 0,38.924 71.417,110.341 0,181.758 "/></g></g></svg>';
        const icon_mic = '<svg fill="#000000" height="16px" width="16px" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <g> <path d="M275.333,47.36c-9.892,13.171-16.809,28.133-20.491,43.971L397.031,233.52c15.834-3.686,30.791-10.614,43.958-20.503 L275.333,47.36z"/> </g> </g> <g> <g> <path d="M245.828,130.001L39.935,351.282l38.815,38.815c-18.243,21.376-21.458,35.552-24.34,48.289 c-2.975,13.143-5.545,24.493-30.822,49.771L47.429,512c32.17-32.17,36.258-50.232,39.866-66.168 c2.247-9.924,4.127-18.212,15.358-31.83l34.416,34.416l221.283-205.893L245.828,130.001z M213.806,302.997l-28.451-28.451 l23.841-23.841l28.451,28.451L213.806,302.997z"/> </g> </g> <g> <g> <path d="M453.753,34.598c-42.089-42.09-108.255-45.773-154.569-11.069l165.649,165.649c15.299-20.354,23.58-44.993,23.578-70.908 C488.412,86.663,476.103,56.947,453.753,34.598z"/></g> </g> </g></svg>';
        const icon_help ='<svg width="16px" height="16px" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="none" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g fill="#000000"> <path fill-rule="evenodd" d="M8.197 4.523a1.532 1.532 0 00-1.051.196c-.318.19-.563.49-.687.85a.75.75 0 01-1.418-.49c.239-.69.71-1.274 1.335-1.648a3.032 3.032 0 012.079-.386 3.057 3.057 0 011.829 1.065 3.13 3.13 0 01.716 2c0 .487-.092.905-.275 1.266-.182.36-.431.62-.679.817-.194.156-.41.291-.581.398l-.096.06a2.507 2.507 0 00-.452.34.643.643 0 00-.172.292.75.75 0 01-1.499-.033c0-.163.035-.324.086-.479.08-.243.232-.543.515-.832.239-.243.505-.419.72-.554.044-.029.086-.056.126-.08.169-.106.296-.186.415-.282a.976.976 0 00.279-.323c.059-.117.113-.296.113-.59v-.002a1.63 1.63 0 00-.372-1.041c-.24-.29-.57-.481-.931-.544z" clip-rule="evenodd"/> <path d="M8 11a1 1 0 100 2h.007a1 1 0 100-2H8z"/> <path fill-rule="evenodd" d="M0 8a8 8 0 1116 0A8 8 0 010 8zm8-6.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" clip-rule="evenodd"/> </g> </g></svg>';
      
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
                ${icon_help} help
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
                ${icon_next} next
            </span><br><br>

            <span class="icon mic-btn-${this.#el_exercise_control.id}">
                ${icon_mic} say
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