'use strict';
 
class PracticeWords { 
    #el_listen_and_write = null;
    #el_exercise_control = null
    #el_menu_words = null;
    #el_pixel = null;
    #editor_voice = null;
    #results = [];
 
    #editor_symbol = null;
    #index_listen_and_write = -1;
    #exercises_listen_and_write = [];
    #answer = '';
    recognition_timer = null;
    #menu_level = "A1";
    #menu_parts_of_speech = "nouns";
    to_en = true;
    #show_help = true;
 
    constructor({el_listen_and_write, el_exercise_control, el_menu_words, el_pixel, editor_symbol, to_en=true}) {
        this.#el_listen_and_write = el_listen_and_write;
        this.#el_exercise_control = el_exercise_control;
        this.#el_menu_words = el_menu_words;
        this.#el_pixel = el_pixel;
        this.to_en = to_en;

        this.load_exercises();
        this.#editor_voice = new EditorVoice({callback: (result, id) => this.recognition(result, id)});
        this.#editor_symbol = editor_symbol;
        this.#editor_symbol.createListenAndWrite(this.#el_listen_and_write);    
        this.updateProgress();  
        this.recognition_timer = null;
        this.createMenuWords();
    }

    recognition(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition);
            this.recognition_timer = null;  
        }, 500); 
    }

    speak(sentence){
        this.#editor_voice.speak(sentence);
    }

    micOn(micEl, id){
        this.#editor_voice.micOn(micEl, id);
    }
 
    setRecognition(recognition){
        this.#editor_symbol.setRecognition(recognition);
    }

    genExercisesListenAndWrite(){
        const nextIndex = this.getNextExerciseIndex();
        if (nextIndex === -1) {
            return;
        }
        this.#index_listen_and_write = nextIndex;

        let example = this.#exercises_listen_and_write[this.#index_listen_and_write];
        let example2 = this.#exercises_listen_and_write[Math.floor(Math.random() * this.#exercises_listen_and_write.length)];
        while (example == example2){
            example2 = this.#exercises_listen_and_write[Math.floor(Math.random() * this.#exercises_listen_and_write.length)];
        }
        let example3 = this.#exercises_listen_and_write[Math.floor(Math.random() * this.#exercises_listen_and_write.length)];
        while (example2 == example3 || example == example3){
            example3 = this.#exercises_listen_and_write[Math.floor(Math.random() * this.#exercises_listen_and_write.length)];
        }

        let origin = "";
        let origin2 = "";
        let origin3 = "";
        let word_help = "";
        let sentence_help = "";
        let say_for_ru = '';
        let answer_ru ='';

        if (this.to_en){
            switch (this.#menu_parts_of_speech) {
                case "nouns": 
                    origin = example[3];// ru
                    origin2 = example2[3];
                    origin3 = example3[3];
                    
                    sentence_help = example[5];
                    const slice_nouns = example.slice(0, 2).filter((val) => val !== "");
                    word_help = slice_nouns[Math.floor(Math.random() * slice_nouns.length)];
                    break;
                case "verbs":
                    origin = example[6];
                    origin2 = example2[6];
                    origin3 = example3[6];
                    sentence_help = example[8];
                    const slice_verbs = example.slice(0, 5).filter((val) => val !== "");
                    word_help = slice_verbs[Math.floor(Math.random() * slice_verbs.length)];
                    break;
                case "irregular_verbs":
                    origin = example[5];
                    origin2 = example2[5];
                    origin3 = example3[5];
                    sentence_help = example[7];
                    const slice_irregular_verbs = example.slice(0, 5).filter((val) => val !== "");
                    word_help = slice_irregular_verbs[Math.floor(Math.random() * slice_irregular_verbs.length)];
                    break;
                case "adverbs":
                    origin = example[1];
                    origin2 = example2[1];
                    origin3 = example3[1];
                    sentence_help = example[3];
                    word_help = example[0];
                    break;
                case "adjectives":
                    origin = example[3];
                    origin2 = example2[3];
                    origin3 = example3[3];
                    sentence_help = example[5];
                    const slice_adjectives = example.slice(0, 5).filter((val) => val !== "");
                    word_help = slice_adjectives[Math.floor(Math.random() * slice_adjectives.length)];
                    break;
                case "prepositions":
                    origin = example[1];
                    origin2 = example2[1];
                    origin3 = example3[1];
                    sentence_help = example[3];
                    word_help = example[0];
                    break;
                case "pronouns":
                    origin = example[1];
                    origin2 = example2[1];
                    origin3 = example3[1];
                    sentence_help = example[3];
                    word_help = example[0];
                    break;  
            } 
        }else{
            switch (this.#menu_parts_of_speech) {
                case "nouns": 
                    say_for_ru = example[5];
                    const noun_variants1 = example.slice(0, 2).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * noun_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[5]}<i>)`;// en
                    const noun_variants2 = example2.slice(0, 2).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * noun_variants2.length)]} (<i>${example2[5]}</i>)`;
                    const noun_variants3 = example3.slice(0, 2).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * noun_variants3.length)]} (<i>${example3[5]}</i>)`;
                    sentence_help = '';
                    word_help = example[3];
                    break;
                case "verbs":
                    say_for_ru = example[8];
                    const verb_variants1 = example.slice(0, 5).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * verb_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[8]}</i>)`;
                    const verb_variants2 = example2.slice(0, 5).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * verb_variants2.length)]}  (<i>${example2[8]}</i>)`;
                    const verb_variants3 = example3.slice(0, 5).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * verb_variants3.length)]}  (<i>${example3[8]}</i>)`;
                    sentence_help = '';
                    word_help = example[6];
                    break;
                case "irregular_verbs":
                    say_for_ru = example[7];
                    const iverb_variants1 = example.slice(0, 5).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * iverb_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[7]}</i>)`;
                    const iverb_variants2 = example2.slice(0, 5).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * iverb_variants2.length)]}  (<i>${example2[7]}</i>)`;
                    const iverb_variants3 = example3.slice(0, 5).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * iverb_variants3.length)]}  (<i>${example3[7]}</i>)`;
                    sentence_help = '';
                    word_help = example[5];
                    break;
                case "adverbs":
                    say_for_ru = example[3];
                    answer_ru = example[0];
                    origin = `${example[0]}  (<i>${example[3]}</i>)`;
                    origin2 = `${example2[0]}  (<i>${example2[3]}</i>)`;
                    origin3 = `${example3[0]}  (<i>${example3[3]}</i>)`;
                    sentence_help = '';
                    word_help = example[1];
                    break;
                case "adjectives":
                    say_for_ru = example[5];
                    const adjectives_variants1 = example.slice(0, 3).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * adjectives_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[5]}</i>)`;
                    const adjectives_variants2 = example2.slice(0, 3).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * adjectives_variants2.length)]}  (<i>${example2[5]}</i>)`;
                    const adjectives_variants3 = example3.slice(0, 3).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * adjectives_variants3.length)]}  (<i>${example3[5]}</i>)`;
                    sentence_help = '';
                    word_help = example[3];
                    break;
                case "prepositions":
                    say_for_ru = example[3];
                    answer_ru = example[0];
                    origin = `${example[0]}  (<i>${example[3]}</i>)`;
                    origin2 = `${example2[0]}  (<i>${example2[3]}</i>)`;
                    origin3 = `${example3[0]}  (<i>${example3[3]}</i>)`;
                    sentence_help = '';
                    word_help = example[1];
                    break;
                case "pronouns":
                    say_for_ru = example[3];
                    answer_ru = example[0];
                    origin = `${example[0]} (<i>${example[3]}</i>)`;
                    origin2 = `${example2[0]} (<i>${example2[3]}</i>)`;
                    origin3 = `${example3[0]} (<i>${example3[3]}</i>)`;
                    sentence_help = '';
                    word_help = example[1];
                    break;  
            } 
        }


        if (this.to_en){
            this.#answer = this.textNormalize(word_help);
        }else{
            this.#answer = this.textNormalize(answer_ru);
        }

        
        const options = [origin, origin2, origin3].sort(() => Math.random() - 0.5);
        const quiz_html = `
            <div id="quiz_${this.to_en}">
                ${options.map((val) => `<label><input type="radio" name="answer_${this.to_en}" class="" value="${val}"> ${val}</label><br><br>`).join('')}
            </div>
        `;

        const icon_listen = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" data-d-component="icon" style="color: var(--color-text-secondary); font-size: 16px;"><path d="M4 15.8333V17.1667C4 18.4553 5.04467 19.5 6.33333 19.5C6.70152 19.5 7 19.2015 7 18.8333V14.1667C7 13.7985 6.70152 13.5 6.33333 13.5C5.04467 13.5 4 14.5447 4 15.8333ZM2 12.5C2 6.97715 6.47715 2.5 12 2.5C17.5228 2.5 22 6.97715 22 12.5V17.1667C22 19.5599 20.0599 21.5 17.6667 21.5C16.1939 21.5 15 20.3061 15 18.8333V14.1667C15 12.6939 16.1939 11.5 17.6667 11.5C18.523 11.5 19.3214 11.7484 19.9936 12.1771C19.8242 7.90854 16.3101 4.5 12 4.5C7.68986 4.5 4.17583 7.90854 4.0064 12.1771C4.6786 11.7484 5.47696 11.5 6.33333 11.5C7.80609 11.5 9 12.6939 9 14.1667V18.8333C9 20.3061 7.80609 21.5 6.33333 21.5C3.9401 21.5 2 19.5599 2 17.1667V12.5ZM20 15.8333C20 14.5447 18.9553 13.5 17.6667 13.5C17.2985 13.5 17 13.7985 17 14.1667V18.8333C17 19.2015 17.2985 19.5 17.6667 19.5C18.9553 19.5 20 18.4553 20 17.1667V15.8333Z" fill="currentColor"></path></svg>';

        let control = `
            <span class="icon play-btn-${this.#el_exercise_control.id}">${icon_listen} listen </span></br></br>
            <span class="icon help-btn-${this.#el_exercise_control.id}">🔎 </span>
            <span class="word-help" ${this.to_en && !this.#show_help ? 'hidden' : ''}>
                <b>${word_help}</b>${sentence_help ? `: <i>${sentence_help}</i>` : ''}
            </span>
            <span class="text-span" id="clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}">${origin}</span></br></br>
            
            <span> choose the correct answer:</br>
            ${quiz_html}
            </span>
            <span class="icon mic-btn-${this.#el_exercise_control.id}">🎙️ pronunciation check </span></br></br></br>
            <span class="icon next-btn-${this.#el_exercise_control.id}">⏭️ next </span></br></br>
        `;
        
        this.#el_exercise_control.innerHTML = `<p>${control}</p>`;
        
        this.#el_exercise_control.querySelector(`.play-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            if (this.to_en){
                this.playSentence(word_help);
            }else{
                this.playSentence(say_for_ru); 
            }
        });
        
        this.#el_exercise_control.querySelector(`.help-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           // TODO: there is no reason to keep the logic of showing the tooltip in EditorVoice
           showClue(`clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`);// from EditorVoice
        });
        
        this.#el_exercise_control.querySelector(`.next-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            this.nextSentence();
        });
        
        this.#el_exercise_control.querySelector(`.mic-btn-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            this.micOn(e.target);
        });


        const quiz = document.getElementById(`quiz_${this.to_en}`);
        quiz.addEventListener('click', (e) => {
            if (e.target.name !== `answer_${this.to_en}`) return;

            quiz.querySelectorAll(`input[name="answer_${this.to_en}"]`).forEach((input) => {
                input.classList.remove('error', 'on');
                input.disabled = true;
            });

            if (e.target.value === origin) {
                e.target.classList.add('on');
                this.#results[this.#index_listen_and_write] += 1;
            } else {
                e.target.classList.add('error');
                this.#results[this.#index_listen_and_write] -= 1;
            }

            this.buildResults();
            this.updateProgress();
        });
    }

    playSentence(sentence){
        this.speak(sentence);
    }

    textNormalize(input) {
        return textNormalize(input);
    }

    nextSentence(){
        if (this.isCompleted()) {
            return;
        }

        this.#editor_symbol.clearEditor();
        this.genExercisesListenAndWrite();
    }

    getAnswer(){
        return this.#answer;
    }

    load_exercises(){
        const level_words = words_get_level(this.#menu_level);

        if (this.#menu_parts_of_speech == "pronouns") {
            this.#exercises_listen_and_write = getRandomMix(words_pronouns, false);
        } else {
            this.#exercises_listen_and_write = getRandomMix(
                level_words[`${this.#menu_parts_of_speech}`], false
            );
        }

        this.#results = Array(this.#exercises_listen_and_write.length).fill(0);
        this.#index_listen_and_write = -1;

        this.buildResults();

        if (this.#editor_symbol) {
            this.updateProgress();
        }
    }

    createMenuWords(){
        this.#el_menu_words.insertAdjacentHTML('beforeend', `
        <select id="level_${this.to_en}" title="уровень">
            <option value="A1">A1</option>
            <option value="A2">A2</option>
            <option value="B1">B1</option>
            <option value="B2">B2</option>
            <option value="C1">C1</option>
        </select>
        <select id="parts_of_speech_${this.to_en}" title="часть речи">
            <option value="nouns">nouns</option>
            <option value="verbs">verbs</option>
            <option value="irregular_verbs">irregular verbs</option>
            <option value="adverbs">adverbs</option>
            <option value="adjectives">adjectives</option>
            <option value="prepositions">prepositions</option>
            <option value="pronouns">pronouns</option>
        </select>
        ${this.to_en ? `
            <label>
                <input type="checkbox" id="show_help_${this.to_en}"
                    ${this.#show_help ? 'checked' : ''}>
                Show word and example
            </label>
        ` : ''}
        <hr><br>
        `);

        const levelSelect = this.#el_menu_words.querySelector(`#level_${this.to_en}`);
        const posSelect = this.#el_menu_words.querySelector(`#parts_of_speech_${this.to_en}`);

        levelSelect.addEventListener('change', (e) => {
            if (!e.target.matches('select')) return;
            this.#menu_level = e.target.value;
            this.load_exercises();
            this.nextSentence();
           
        });

        posSelect.addEventListener('change', (e) => {
            if (!e.target.matches('select')) return;
            this.#menu_parts_of_speech = e.target.value;
            this.load_exercises();
            this.nextSentence();
            
        });

        if (this.to_en) {
            const checkbox = this.#el_menu_words.querySelector(
                `#show_help_${this.to_en}`
            );

            checkbox.addEventListener('change', (e) => {
                this.#show_help = e.target.checked;

                const help = this.#el_exercise_control.querySelector(
                    '.word-help'
                );

                if (help) {
                    help.hidden = !this.#show_help;
                }
            });
        }
    }

    buildResults(){
        const words = this.#exercises_listen_and_write;
        let index_translate = 0;
        
        switch (this.#menu_parts_of_speech) {
            case "nouns": 
                index_translate = 3;
                break;
            case "verbs":
                index_translate = 6;
                break;
            case "irregular_verbs":
                index_translate = 5;
                break;  
            case "adverbs":
                index_translate = 1;
                break;
            case "adjectives":
                index_translate = 3;
                break;
            case "prepositions":
                index_translate = 1;
                break;
            case "pronouns":
                index_translate = 1;
                break;  
        } 

        this.#el_pixel.innerHTML = '';
        const cols = 30;

        let html = '';
        for (let i = 0; i < words.length; i += cols) {
            const chunk = words.slice(i, i + cols);
            const cells = chunk
                .map((item, j) => {
                    const idx = i + j;
                    const score = this.#results[idx];
                    const word = item[0];
                    const translation = item[index_translate];
                    const info = `${word} — ${translation}`;

                    let color = '#ff4444';
                    if (score === 0) {
                        color = '#333';
                    } else if (score > 5) {
                        color = '#44dd44';
                    } else if (score > 0) {
                        color = '#aadd44';
                    }

                    return `<td style="background-color: ${color};" title="${info}">${score}</td>`;
                })
                .join('');
            html += `<tr>${cells}</tr>`;
        }
        this.#el_pixel.innerHTML = html;
    }

    isCompleted() {
        return this.#results.every(score => score > 0);
    }

    getNextExerciseIndex() {
        const total = this.#exercises_listen_and_write.length;

        if (total === 0 || this.isCompleted()) {
            return -1;
        }

        let index = this.#index_listen_and_write;

        for (let i = 0; i < total; i++) {
            index = (index + 1) % total;

            if (this.#results[index] <= 0) {
                return index;
            }
        }

        return -1;
    }

    updateProgress() {
        const completed = this.#results.filter(score => score > 0).length;

        this.#editor_symbol.setProgress(
            completed,
            this.#exercises_listen_and_write.length
        );
    }
}

