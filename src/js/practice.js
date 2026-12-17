'use strict';

class Practice {
    static #microphoneInitialized = false;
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
    #skills = null;

    constructor({el_listen_and_write, el_exercise_control, exercises_listen_and_write=[], editor_symbol}) {
        this.#el_listen_and_write = el_listen_and_write;
        this.#el_exercise_control = el_exercise_control;
        this.#exercises_listen_and_write = exercises_listen_and_write;
        this.#editor_voice = new EditorVoice({callback: (result, id) => this.recognition(result, id)});

        this.#editor_symbol = editor_symbol;
        this.#editor_symbol.createListenAndWrite(this.#el_listen_and_write);

        this.#editor_symbol.attachCallback((result) => {
            this.checkProgress(result);
        });

        this.updateProgress();

        this.recognition_timer = null;
    }

    recognition(recognition, id=null) {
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
        // Audio is recorded independently and stops automatically after silence.
        this.#record.start();
        this.#editor_voice.micOn(micEl, id);
    }

    setRecognition(recognition) {
        this.#editor_symbol.setRecognition(recognition);
    }

    genExercisesListenAndWrite() {
        const nextIndex = this.getNextExerciseIndex();

        if (nextIndex === -1) {
            return;
        }

        // Release the previous audio recording before replacing its HTML element.
        if (this.#record) {
            this.#record.destroy();
            this.#record = null;
        }
        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
            this.recognition_timer = null;
        }

        this.#index_listen_and_write = nextIndex;

        let example = this.#exercises_listen_and_write[this.#index_listen_and_write];

        let origin = example[0];
        this.#answer = g_textNormalize(origin);      

        let control = `
            <label>
                <input type="checkbox"
                    class="word-puzzle-checkbox"
                    ${this.#show_word_puzzle ? 'checked' : ''}>
                Use puzzle
            </label><br><br>
            <span class="icon play-btn-${this.#el_exercise_control.id}">
            ${g_icons.listen} 
             listen </span></br></br>
            <span class="icon help-btn-${this.#el_exercise_control.id}">${g_icons.help} help</span> (${example[1]})
            <span class="word-puzzle"
                ${this.#show_word_puzzle ? '' : 'hidden'}>
            </span>
            <span class="text-span" id="clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}">${origin}</span></br></br>
            <span class="icon next-btn-${this.#el_exercise_control.id}">${g_icons.next} next </span></br></br>
            <span class="icon mic-btn-${this.#el_exercise_control.id}">${g_icons.mic} say </span></br><br>
            <audio id="recorded-audio-${this.#el_exercise_control.id}" controls style="display:none; width:100%;"></audio>
        `;

        this.#el_exercise_control.innerHTML = `<p>${control}</p>`;


        const puzzleCheckbox = this.#el_exercise_control.querySelector(
            '.word-puzzle-checkbox'
        );
        const wordPuzzle = this.#el_exercise_control.querySelector(
            '.word-puzzle'
        );
        wordPuzzle.textContent = this.shuffleWords(origin);
        this.#skills = LanguageSkills.begin({
            field: this.#editor_symbol.inputElement,
            prompt: () => LanguageSkills.visible(wordPuzzle) || LanguageSkills.visible(this.#el_exercise_control.querySelector('.text-span')),
            listening: true
        });
        puzzleCheckbox.addEventListener('change', (e) => {
            this.#show_word_puzzle = e.target.checked;
            wordPuzzle.hidden = !this.#show_word_puzzle;
            this.#skills?.observe();
        });

  
        // Record only receives the generated audio element.
        const audio = this.#el_exercise_control.querySelector(`#recorded-audio-${this.#el_exercise_control.id}`);
        this.#record = new Record(audio);

        this.#el_exercise_control.querySelector(`.play-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
             
            this.playSentence(origin);
        });

        this.#el_exercise_control.querySelector(`.help-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            // TODO: there is no reason to keep the logic of showing the tooltip in EditorVoice
            showClue(`clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`);
            this.#skills?.observe();
        });

        this.#el_exercise_control.querySelector(`.next-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            this.nextSentence();
        });

        this.#el_exercise_control.querySelector(`.mic-btn-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            this.micOn(e.currentTarget);
        });

        // TODO: убрать стартовый шум включения микрофона
        if (!Practice.#microphoneInitialized) {
            Practice.#microphoneInitialized = true;
            const record = this.#record;
            const button = this.#el_exercise_control.querySelector(
                `.mic-btn-${this.#el_exercise_control.id}`
            );
            record.discardRecording = true;
            button.click();
            setTimeout(() => {
                button.click();
                record.stop();
                record.discardRecording = false;
            }, 500);
        }
    }

    playSentence(sentence) {
        this.#editor_voice.speak(sentence, this.#skills?.audioEvidence());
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

        if (this.#completed.has(this.#index_listen_and_write)) return;

        this.#completed.add(this.#index_listen_and_write);

        if (typeof DailyActivity !== "undefined") {
            DailyActivity.addGrammar();
            this.#skills?.complete();
        }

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

    shuffleWords(sentence) {
        const words = sentence
            .toLowerCase()
            .replace(/[.,!?;:…()"]/g, '')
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
}