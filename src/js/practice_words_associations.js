'use strict';
 
class PracticeWordsAssociations { 
    #el_listen_and_write = null;
    #el_exercise_control = null
    #el_menu_words = null;
    #el_pixel = null;
    #editor_voice = null;
    #skills = null;
    #results = [];
 
    #editor_symbol = null;
    #index_listen_and_write = -1;
    #exercises_listen_and_write = [];
    #answer = '';
    recognition_timer = null;
    #menu_level = "A1";
    #menu_parts_of_speech = "nouns";
 
    #show_help = true;
  
    constructor({el_listen_and_write, el_exercise_control, el_menu_words, el_pixel, editor_symbol}) {
        this.#el_listen_and_write = el_listen_and_write;
        this.#el_exercise_control = el_exercise_control;
        this.#el_menu_words = el_menu_words;
        this.#el_pixel = el_pixel;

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
        const attempt = this.#skills;
        this.recognition_timer = setTimeout(() => {
            if (attempt === this.#skills) this.setRecognition(recognition);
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
        let example4 = this.#exercises_listen_and_write[Math.floor(Math.random() * this.#exercises_listen_and_write.length)];
        while (example3 == example4 || example2 == example4 || example == example4){
            example4 = this.#exercises_listen_and_write[Math.floor(Math.random() * this.#exercises_listen_and_write.length)];
        }

        let origin = "";
        let origin2 = "";
        let origin3 = "";
        let origin4 = "";
        let ex = "";
        let ex2 = "";
        let ex3 = "";
        let ex4 = "";
        let associations = "";
     
        switch (this.#menu_parts_of_speech) {
            case "nouns": 
                const noun_variants = example.slice(0, 2).filter(val => val !== "");
                origin = example[Math.floor(Math.random() * noun_variants.length)];
                const noun_variants2 = example2.slice(0, 2).filter(val => val !== "");
                origin2 = example2[Math.floor(Math.random() * noun_variants2.length)];
                const noun_variants3 = example3.slice(0, 2).filter(val => val !== "");
                origin3 = example3[Math.floor(Math.random() * noun_variants3.length)];
                const noun_variants4 = example4.slice(0, 2).filter(val => val !== "");
                origin4 = example4[Math.floor(Math.random() * noun_variants4.length)];
                ex = example[5].join(' ');
                ex2 = example2[5].join(' ');
                ex3 = example3[5].join(' ');
                ex4 = example4[5].join(' ');
                associations = example[7].join(', ');
                break;
            case "verbs":
                const verb_variants = example.slice(0, 5).filter(val => val !== "");
                origin = example[Math.floor(Math.random() * verb_variants.length)];
                const verb_variants2 = example2.slice(0, 5).filter(val => val !== "");
                origin2 = example2[Math.floor(Math.random() * verb_variants2.length)];
                const verb_variants3 = example3.slice(0, 5).filter(val => val !== "");
                origin3 = example3[Math.floor(Math.random() * verb_variants3.length)];
                const verb_variants4 = example4.slice(0, 5).filter(val => val !== "");
                origin4 = example4[Math.floor(Math.random() * verb_variants4.length)];           
                ex = example[8].join(' ');
                ex2 = example2[8].join(' ');
                ex3 = example3[8].join(' ');
                ex4 = example4[8].join(' ');
                associations = example[10].join(', ');
                break;
            case "irregular_verbs":
                const irregular_verbs_variants = example.slice(0, 5).filter(val => val !== "");
                origin = example[Math.floor(Math.random() * irregular_verbs_variants.length)];
                const irregular_verb_variants2 = example2.slice(0, 5).filter(val => val !== "");
                origin2 = example2[Math.floor(Math.random() * irregular_verb_variants2.length)];
                const irregular_verb_variants3 = example3.slice(0, 5).filter(val => val !== "");
                origin3 = example3[Math.floor(Math.random() * irregular_verb_variants3.length)];
                const irregular_verb_variants4 = example4.slice(0, 5).filter(val => val !== "");
                origin4 = example4[Math.floor(Math.random() * irregular_verb_variants4.length)];                
                ex = example[8].join(' ');
                ex2 = example2[8].join(' ');
                ex3 = example3[8].join(' ');
                ex4 = example4[8].join(' ');
                associations = example[10].join(', ');
                break;
            case "adverbs":
                origin = example[0];
                origin2 = example2[0];
                origin3 = example3[0];
                origin4 = example4[0];
                ex = example[3].join(' ');
                ex2 = example2[3].join(' ');
                ex3 = example3[3].join(' ');
                ex4 = example4[3].join(' ');
                associations = example[5].join(', ');
                break;
            case "adjectives":
                const adjectives_variants = example.slice(0, 3).filter(val => val !== "");
                origin = example[Math.floor(Math.random() * adjectives_variants.length)];
                const adjectives_variants2 = example2.slice(0, 3).filter(val => val !== "");
                origin2 = example2[Math.floor(Math.random() * adjectives_variants2.length)];
                const adjectives_variants3 = example3.slice(0, 3).filter(val => val !== "");
                origin3 = example3[Math.floor(Math.random() * adjectives_variants3.length)];
                const adjectives_variants4 = example4.slice(0, 3).filter(val => val !== "");
                origin4 = example4[Math.floor(Math.random() * adjectives_variants4.length)];                
                ex = example[5].join(' ');
                ex2 = example2[5].join(' ');
                ex3 = example3[5].join(' ');
                ex4 = example4[5].join(' ');
                associations = example[7].join(', ');
                break;
            case "prepositions":
                origin = example[0];
                origin2 = example2[0];
                origin3 = example3[0];
                origin4 = example4[0];
                ex = example[3].join(' ');
                ex2 = example2[3].join(' ');
                ex3 = example3[3].join(' ');
                ex4 = example4[3].join(' ');
                associations = example[5].join(', ');
                break;
            case "pronouns":
                origin = example[0];
                origin2 = example2[0];
                origin3 = example3[0];
                origin4 = example4[0];
                ex = example[3].join(' ');
                ex2 = example2[3].join(' ');
                ex3 = example3[3].join(' ');
                ex4 = example4[3].join(' ');
                associations = example[5].join(', ');
                break;  
        } 
    
        this.#answer = g_textNormalize(origin);
      
        const options = [[origin,ex], [origin2,ex2], [origin3,ex3], [origin4,ex4]].sort(() => Math.random() - 0.5);
        const quiz_html = `
            <div id="quiz_associations">
                ${options.map(([val,examples]) => `<label><input type="radio" name="answer_associations" class="" value="${val}"><i>${val} (${examples})</i></label><br><br>`).join('')}
            </div>
        `;
 
        let control = `
            <span class="icon play-btn-${this.#el_exercise_control.id}">${g_icons.listen} listen </span></br></br>
            <span class="icon help-btn-${this.#el_exercise_control.id}">${g_icons.help} </span>
            <span class="word-help" ${!this.#show_help ? 'hidden' : ''}><b>${associations}</b></span>
            <span class="text-span" id="clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}">${origin}</span></br></br>
            
            <span> choose the correct answer:</br>
            ${quiz_html}
            </span>
            <span class="icon mic-btn-${this.#el_exercise_control.id}">${g_icons.mic} pronunciation check </span></br></br></br>
            <span class="icon next-btn-${this.#el_exercise_control.id}">${g_icons.next} next </span></br></br>
        `;
        
        this.#el_exercise_control.innerHTML = `<p>${control}</p>`;
        this.#skills = LanguageSkills.begin({
            field: this.#editor_symbol.inputElement,
            prompt: () => LanguageSkills.visible(this.#el_exercise_control.querySelector('.word-help')),
            reading: () => LanguageSkills.visible(this.#el_exercise_control.querySelector('.word-help')) || LanguageSkills.visible(this.#el_exercise_control.querySelector('#quiz_associations')) || LanguageSkills.visible(this.#el_exercise_control.querySelector('.text-span')),
            blocked: () => LanguageSkills.visible(this.#el_exercise_control.querySelector('.text-span')),
            listening: true, word: true
        });
        
        this.#el_exercise_control.querySelector(`.play-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            this.playSentence(associations);
        });
        
        this.#el_exercise_control.querySelector(`.help-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           // TODO: there is no reason to keep the logic of showing the tooltip in EditorVoice
           showClue(`clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`);// from EditorVoice
           this.#skills?.observe();
        });
        
        this.#el_exercise_control.querySelector(`.next-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            this.nextSentence();
        });
        
        this.#el_exercise_control.querySelector(`.mic-btn-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            this.micOn(e.target);
        });

        const quiz = document.getElementById(`quiz_associations`);
        quiz.addEventListener('click', (e) => {
            if (e.target.name !== `answer_associations`) return;

            quiz.querySelectorAll(`input[name="answer_associations"]`).forEach((input) => {
                input.classList.remove('error', 'on');
                input.disabled = true;
            });

            if (e.target.value === origin) {
                e.target.classList.add('on');
                this.#results[this.#index_listen_and_write] += 1;
                if (typeof DailyActivity !== "undefined") {
                    DailyActivity.addWord("associations");
                    this.#skills?.complete();
                }
            } else {
                e.target.classList.add('error');
                this.#results[this.#index_listen_and_write] -= 1;
            }

            this.buildResults();
            this.updateProgress();
        });
    }

    playSentence(sentence){
        this.#editor_voice.speak(sentence, this.#skills?.audioEvidence());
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
        <select id="level_associations" title="уровень">
            <option value="A1">A1</option>
            <option value="A2">A2</option>
            <option value="B1">B1</option>
            <option value="B2">B2</option>
            <option value="C1">C1</option>
        </select>
        <select id="parts_of_speech_associations" title="часть речи">
            <option value="nouns">nouns</option>
            <option value="verbs">verbs</option>
            <option value="irregular_verbs">irregular verbs</option>
            <option value="adverbs">adverbs</option>
            <option value="adjectives">adjectives</option>
            <option value="prepositions">prepositions</option>
            <option value="pronouns">pronouns</option>
        </select>
        <label title="скрыть слово задания">
                <input type="checkbox" id="show_help_associations"
                    ${this.#show_help ? 'checked' : ''}>
                show the task words  
        </label>  
        <hr><br>
        `);

        const levelSelect = this.#el_menu_words.querySelector(`#level_associations`);
        const posSelect = this.#el_menu_words.querySelector(`#parts_of_speech_associations`);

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

        const checkbox = this.#el_menu_words.querySelector(
            `#show_help_associations`
        );

        checkbox.addEventListener('change', (e) => {
            this.#show_help = e.target.checked;

            const help = this.#el_exercise_control.querySelector(
                '.word-help'
            );

            if (help) {
                help.hidden = !this.#show_help;
                this.#skills?.observe();
            }
        });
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
