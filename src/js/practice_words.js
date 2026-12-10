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
    #show_help_all_answer_value_options = true;
    #show_help_all_translation_options = true;
 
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
                    if (this.#show_help_all_answer_value_options){
                        origin = example[3];// ru
                        origin2 = example2[3];
                        origin3 = example3[3];
                    }else{
                        let answer_arr = example[3].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[3].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[3].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[5][0];
                    const slice_nouns = example.slice(0, 2).filter((val) => val !== "");
                    word_help = slice_nouns[Math.floor(Math.random() * slice_nouns.length)];
                    break;
                case "verbs":
                    if (this.#show_help_all_answer_value_options){
                        origin = example[6];
                        origin2 = example2[6];
                        origin3 = example3[6];
                    }else{
                        let answer_arr = example[6].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[6].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[6].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[8][0];
                    const slice_verbs = example.slice(0, 5).filter((val) => val !== "");
                    word_help = slice_verbs[Math.floor(Math.random() * slice_verbs.length)];
                    break;
                case "irregular_verbs":
                    if (this.#show_help_all_answer_value_options){
                        origin = example[5];
                        origin2 = example2[5];
                        origin3 = example3[5];
                    }else{
                        let answer_arr = example[5].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[5].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[5].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[7][0];
                    const slice_irregular_verbs = example.slice(0, 5).filter((val) => val !== "");
                    word_help = slice_irregular_verbs[Math.floor(Math.random() * slice_irregular_verbs.length)];
                    break;
                case "adverbs":
                    if (this.#show_help_all_answer_value_options){
                        origin = example[1];
                        origin2 = example2[1];
                        origin3 = example3[1];
                    }else{
                        let answer_arr = example[1].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[1].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[1].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[3][0];
                    word_help = example[0];
                    break;
                case "adjectives":
                    if (this.#show_help_all_answer_value_options){
                        origin = example[3];// ru
                        origin2 = example2[3];
                        origin3 = example3[3];
                    }else{
                        let answer_arr = example[3].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[3].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[3].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[5][0];
                    const slice_adjectives = example.slice(0, 5).filter((val) => val !== "");
                    word_help = slice_adjectives[Math.floor(Math.random() * slice_adjectives.length)];
                    break;
                case "prepositions":
                    if (this.#show_help_all_answer_value_options){
                        origin = example[1];
                        origin2 = example2[1];
                        origin3 = example3[1];
                    }else{
                        let answer_arr = example[1].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[1].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[1].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[3][0];
                    word_help = example[0];
                    break;
                case "pronouns":
                    if (this.#show_help_all_answer_value_options){
                        origin = example[1];
                        origin2 = example2[1];
                        origin3 = example3[1];
                    }else{
                        let answer_arr = example[1].split(',');
                        origin = answer_arr[Math.floor(Math.random() * answer_arr.length)];  
                        let answer2_arr = example2[1].split(',');
                        origin2 = answer2_arr[Math.floor(Math.random() * answer2_arr.length)]; 
                        let answer3_arr = example3[1].split(',');
                        origin3 = answer3_arr[Math.floor(Math.random() * answer3_arr.length)]; 
                    }
                    sentence_help = example[3][0];
                    word_help = example[0];
                    break;  
            } 
        }else{
            switch (this.#menu_parts_of_speech) {
                case "nouns": 
                    say_for_ru = example[5][0];
                    const noun_variants1 = example.slice(0, 2).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * noun_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[5].join(' ')}<i>)`;// en
                    const noun_variants2 = example2.slice(0, 2).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * noun_variants2.length)]} (<i>${example2[5].join(' ')}</i>)`;
                    const noun_variants3 = example3.slice(0, 2).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * noun_variants3.length)]} (<i>${example3[5].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[3];// all
                    }else{
                        let q_arr = example[3].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
                     
                    break;
                case "verbs":
                    //const verb_variants = example[8].filter(val => val !== "");
                    say_for_ru = example[8][0];
                    const verb_variants1 = example.slice(0, 5).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * verb_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[8].join(' ')}</i>)`;
                    const verb_variants2 = example2.slice(0, 5).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * verb_variants2.length)]}  (<i>${example2[8].join(' ')}</i>)`;
                    const verb_variants3 = example3.slice(0, 5).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * verb_variants3.length)]}  (<i>${example3[8].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[6];
                    }else{
                        let q_arr = example[6].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
                    break;
                case "irregular_verbs":
                    say_for_ru = example[7][0];
                    const iverb_variants1 = example.slice(0, 5).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * iverb_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[7].join(' ')}</i>)`;
                    const iverb_variants2 = example2.slice(0, 5).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * iverb_variants2.length)]}  (<i>${example2[7].join(' ')}</i>)`;
                    const iverb_variants3 = example3.slice(0, 5).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * iverb_variants3.length)]}  (<i>${example3[7].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[5];
                    }else{
                        let q_arr = example[5].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
                    break;
                case "adverbs":
                    say_for_ru = example[3][0];
                    answer_ru = example[0];
                    origin = `${example[0]}  (<i>${example[3].join(' ')}</i>)`;
                    origin2 = `${example2[0]}  (<i>${example2[3].join(' ')}</i>)`;
                    origin3 = `${example3[0]}  (<i>${example3[3].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[1];
                    }else{
                        let q_arr = example[1].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
                    break;
                case "adjectives":
                    say_for_ru = example[5];
                    const adjectives_variants1 = example.slice(0, 3).filter(val => val !== "");
                    answer_ru = example[Math.floor(Math.random() * adjectives_variants1.length)];
                    origin = `${answer_ru}  (<i>${example[5].join(' ')}</i>)`;
                    const adjectives_variants2 = example2.slice(0, 3).filter(val => val !== "");
                    origin2 = `${example2[Math.floor(Math.random() * adjectives_variants2.length)]}  (<i>${example2[5].join(' ')}</i>)`;
                    const adjectives_variants3 = example3.slice(0, 3).filter(val => val !== "");
                    origin3 = `${example3[Math.floor(Math.random() * adjectives_variants3.length)]}  (<i>${example3[5].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[3];
                    }else{
                        let q_arr = example[3].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
                    break;
                case "prepositions":
                    say_for_ru = example[3];
                    answer_ru = example[0];
                    origin = `${example[0]}  (<i>${example[3].join(' ')}</i>)`;
                    origin2 = `${example2[0]}  (<i>${example2[3].join(' ')}</i>)`;
                    origin3 = `${example3[0]}  (<i>${example3[3].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[1];
                    }else{
                        let q_arr = example[1].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
                    break;
                case "pronouns":
                    say_for_ru = example[3];
                    answer_ru = example[0];
                    origin = `${example[0]} (<i>${example[3].join(' ')}</i>)`;
                    origin2 = `${example2[0]} (<i>${example2[3].join(' ')}</i>)`;
                    origin3 = `${example3[0]} (<i>${example3[3].join(' ')}</i>)`;
                    sentence_help = '';
                    if (this.#show_help_all_translation_options){
                        word_help = example[1];
                    }else{
                        let q_arr = example[1].split(',');
                        word_help = q_arr[Math.floor(Math.random() * q_arr.length)];                        
                    }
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

        const icon_next = '<svg fill="#000000" version="1.1" id="Capa_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="16px" height="16px" viewBox="0 0 220.682 220.682" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <polygon points="92.695,38.924 164.113,110.341 92.695,181.758 120.979,210.043 220.682,110.341 120.979,10.639 "/> <polygon points="28.284,210.043 127.986,110.341 28.284,10.639 0,38.924 71.417,110.341 0,181.758 "/></g></g></svg>';
        const icon_mic = '<svg fill="#000000" height="16px" width="16px" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <g> <path d="M275.333,47.36c-9.892,13.171-16.809,28.133-20.491,43.971L397.031,233.52c15.834-3.686,30.791-10.614,43.958-20.503 L275.333,47.36z"/> </g> </g> <g> <g> <path d="M245.828,130.001L39.935,351.282l38.815,38.815c-18.243,21.376-21.458,35.552-24.34,48.289 c-2.975,13.143-5.545,24.493-30.822,49.771L47.429,512c32.17-32.17,36.258-50.232,39.866-66.168 c2.247-9.924,4.127-18.212,15.358-31.83l34.416,34.416l221.283-205.893L245.828,130.001z M213.806,302.997l-28.451-28.451 l23.841-23.841l28.451,28.451L213.806,302.997z"/> </g> </g> <g> <g> <path d="M453.753,34.598c-42.089-42.09-108.255-45.773-154.569-11.069l165.649,165.649c15.299-20.354,23.58-44.993,23.578-70.908 C488.412,86.663,476.103,56.947,453.753,34.598z"/></g> </g> </g></svg>';
        const icon_help ='<svg width="16px" height="16px" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="none" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g fill="#000000"> <path fill-rule="evenodd" d="M8.197 4.523a1.532 1.532 0 00-1.051.196c-.318.19-.563.49-.687.85a.75.75 0 01-1.418-.49c.239-.69.71-1.274 1.335-1.648a3.032 3.032 0 012.079-.386 3.057 3.057 0 011.829 1.065 3.13 3.13 0 01.716 2c0 .487-.092.905-.275 1.266-.182.36-.431.62-.679.817-.194.156-.41.291-.581.398l-.096.06a2.507 2.507 0 00-.452.34.643.643 0 00-.172.292.75.75 0 01-1.499-.033c0-.163.035-.324.086-.479.08-.243.232-.543.515-.832.239-.243.505-.419.72-.554.044-.029.086-.056.126-.08.169-.106.296-.186.415-.282a.976.976 0 00.279-.323c.059-.117.113-.296.113-.59v-.002a1.63 1.63 0 00-.372-1.041c-.24-.29-.57-.481-.931-.544z" clip-rule="evenodd"/> <path d="M8 11a1 1 0 100 2h.007a1 1 0 100-2H8z"/> <path fill-rule="evenodd" d="M0 8a8 8 0 1116 0A8 8 0 010 8zm8-6.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" clip-rule="evenodd"/> </g> </g></svg>';
      

        let control = `
            <span class="icon play-btn-${this.#el_exercise_control.id}">${icon_listen} listen </span></br></br>
            <span class="icon help-btn-${this.#el_exercise_control.id}">${icon_help} </span>
            <span class="word-help" ${this.to_en && !this.#show_help ? 'hidden' : ''}>
                <b>${word_help}</b>${sentence_help ? `: <i>${sentence_help}</i>` : ''}
            </span>
            <span class="text-span" id="clue-easy-${this.#el_exercise_control.id}-${this.#index_listen_and_write}">${origin}</span></br></br>
            
            <span> choose the correct answer:</br>
            ${quiz_html}
            </span>
            <span class="icon mic-btn-${this.#el_exercise_control.id}">${icon_mic} pronunciation check </span></br></br></br>
            <span class="icon next-btn-${this.#el_exercise_control.id}">${icon_next} next </span></br></br>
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
            <label title="скрыть слово задания">
                <input type="checkbox" id="show_help_${this.to_en}"
                    ${this.#show_help ? 'checked' : ''}>
                show the task words  
            </label>
            <label title="показывать все варианты значений ответа или один случайный">
                <input type="checkbox" id="show_help_all_answer_value_options_${this.to_en}"
                    ${this.#show_help_all_answer_value_options ? 'checked' : ''}>
                show all answer value options
            </label>
        ` : 
        `
            <label title="ограничить задание одним случайным значением или показать все значения слова">
                <input type="checkbox" id="show_help_all_translation_options_${this.to_en}"
                    ${this.#show_help_all_translation_options ? 'checked' : ''}>
                show all translation options
            </label>
        `}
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

            const checkbox2 = this.#el_menu_words.querySelector(
                `#show_help_all_answer_value_options_${this.to_en}`
            );

            checkbox2.addEventListener('change', (e) => {
                this.#show_help_all_answer_value_options = e.target.checked;
            });

        }else{
            const checkbox = this.#el_menu_words.querySelector(
                `#show_help_all_translation_options_${this.to_en}`
            );

            checkbox.addEventListener('change', (e) => {
                this.#show_help_all_translation_options = e.target.checked;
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

