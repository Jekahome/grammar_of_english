'use strict';
 
class PracticeYourPlans { 
    #el_listen_and_write = null;
    #el_exercise_control = null
    #editor_voice_1 = null;
    #editor_voice_2 = null;
    #editor_voice_3 = null;
    #editor_voice_4 = null;
    #editor_voice_5 = null;
 
    //#editor_symbol = null;
    #index_listen_and_write = -1;
    #exercises_listen_and_write = [];
    recognition_timer = null;
    #records = [];
    static #microphoneInitialized = false;

    constructor({el_listen_and_write, el_exercise_control, exercises_listen_and_write=[]}) {
        this.#el_listen_and_write = el_listen_and_write;
        this.#el_exercise_control = el_exercise_control;
        this.#exercises_listen_and_write = getRandomMix(exercises_listen_and_write, false);
    
        this.#editor_voice_1 = new EditorVoice({callback: (result, id) => this.recognition_1(result, id)});
        this.#editor_voice_2 = new EditorVoice({callback: (result, id) => this.recognition_2(result, id)});
        this.#editor_voice_3 = new EditorVoice({callback: (result, id) => this.recognition_3(result, id)});
        this.#editor_voice_4 = new EditorVoice({callback: (result, id) => this.recognition_4(result, id)});
        this.#editor_voice_5 = new EditorVoice({callback: (result, id) => this.recognition_5(result, id)});

        this.recognition_timer = null;
    }

    recognition_1(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition, 1);
            this.recognition_timer = null;  
        }, 500); 
    }
    recognition_2(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition, 2);
            this.recognition_timer = null;  
        }, 500); 
    }
    recognition_3(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition, 3);
            this.recognition_timer = null;  
        }, 500); 
    }
    recognition_4(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition, 4);
            this.recognition_timer = null;  
        }, 500); 
    }
    recognition_5(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition, 5);
            this.recognition_timer = null;  
        }, 500); 
    }

    speak(sentence, question_number){
        switch (question_number) {
            case 1: 
                this.#editor_voice_1.speak(sentence);
                break;
            case 2:
                this.#editor_voice_2.speak(sentence);
                break;
            case 3:
                this.#editor_voice_3.speak(sentence);
                break;
            case 4:
                this.#editor_voice_4.speak(sentence);
                break; 
            case 5:
                this.#editor_voice_5.speak(sentence);
                break;     
        } 
    }
   
    micOn(micEl, id, question_number){
        switch (question_number) {
            case 1: 
                this.#editor_voice_1.micOn(micEl, id);
                break;
            case 2:
                this.#editor_voice_2.micOn(micEl, id);
                break;
            case 3:
                this.#editor_voice_3.micOn(micEl, id);
                break;
            case 4:
                this.#editor_voice_4.micOn(micEl, id);
                break; 
            case 5:
                this.#editor_voice_5.micOn(micEl, id);
                break;                 
        } 
    }

    setRecognition(recognition, question_number){
        const answer = this.#el_exercise_control.querySelector(`#answer-${question_number}-${this.#el_exercise_control.id}`);
        if (answer) answer.value = recognition;
    }
   
    genExercisesListenAndWrite(){
        this.#records.forEach(record => record.destroy());
        this.#records = [];

        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
            this.recognition_timer = null;
        }

        this.#index_listen_and_write += 1;
          
        if (this.#index_listen_and_write == this.#exercises_listen_and_write.length){
            this.#index_listen_and_write = 0;
        }
        let example = this.#exercises_listen_and_write[this.#index_listen_and_write];
        
        let origin = example[0];
        let translate = example[1];
        let question_1 = example[2];
        let question_2 = example[3];
        let question_3 = example[4];
        let question_4 = example[5];
        let question_5 = example[6];
        let nouns = example[7];

        const icon_listen = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" data-d-component="icon" style="color: var(--color-text-secondary); font-size: 16px;"><path d="M4 15.8333V17.1667C4 18.4553 5.04467 19.5 6.33333 19.5C6.70152 19.5 7 19.2015 7 18.8333V14.1667C7 13.7985 6.70152 13.5 6.33333 13.5C5.04467 13.5 4 14.5447 4 15.8333ZM2 12.5C2 6.97715 6.47715 2.5 12 2.5C17.5228 2.5 22 6.97715 22 12.5V17.1667C22 19.5599 20.0599 21.5 17.6667 21.5C16.1939 21.5 15 20.3061 15 18.8333V14.1667C15 12.6939 16.1939 11.5 17.6667 11.5C18.523 11.5 19.3214 11.7484 19.9936 12.1771C19.8242 7.90854 16.3101 4.5 12 4.5C7.68986 4.5 4.17583 7.90854 4.0064 12.1771C4.6786 11.7484 5.47696 11.5 6.33333 11.5C7.80609 11.5 9 12.6939 9 14.1667V18.8333C9 20.3061 7.80609 21.5 6.33333 21.5C3.9401 21.5 2 19.5599 2 17.1667V12.5ZM20 15.8333C20 14.5447 18.9553 13.5 17.6667 13.5C17.2985 13.5 17 13.7985 17 14.1667V18.8333C17 19.2015 17.2985 19.5 17.6667 19.5C18.9553 19.5 20 18.4553 20 17.1667V15.8333Z" fill="currentColor"></path></svg>';
        const icon_next = '<svg fill="#000000" version="1.1" id="Capa_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="16px" height="16px" viewBox="0 0 220.682 220.682" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <polygon points="92.695,38.924 164.113,110.341 92.695,181.758 120.979,210.043 220.682,110.341 120.979,10.639 "/> <polygon points="28.284,210.043 127.986,110.341 28.284,10.639 0,38.924 71.417,110.341 0,181.758 "/></g></g></svg>';
        const icon_mic = '<svg fill="#000000" height="16px" width="16px" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <g> <path d="M275.333,47.36c-9.892,13.171-16.809,28.133-20.491,43.971L397.031,233.52c15.834-3.686,30.791-10.614,43.958-20.503 L275.333,47.36z"/> </g> </g> <g> <g> <path d="M245.828,130.001L39.935,351.282l38.815,38.815c-18.243,21.376-21.458,35.552-24.34,48.289 c-2.975,13.143-5.545,24.493-30.822,49.771L47.429,512c32.17-32.17,36.258-50.232,39.866-66.168 c2.247-9.924,4.127-18.212,15.358-31.83l34.416,34.416l221.283-205.893L245.828,130.001z M213.806,302.997l-28.451-28.451 l23.841-23.841l28.451,28.451L213.806,302.997z"/> </g> </g> <g> <g> <path d="M453.753,34.598c-42.089-42.09-108.255-45.773-154.569-11.069l165.649,165.649c15.299-20.354,23.58-44.993,23.578-70.908 C488.412,86.663,476.103,56.947,453.753,34.598z"/></g> </g> </g></svg>';
        const icon_help ='<svg width="16px" height="16px" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="none" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g fill="#000000"> <path fill-rule="evenodd" d="M8.197 4.523a1.532 1.532 0 00-1.051.196c-.318.19-.563.49-.687.85a.75.75 0 01-1.418-.49c.239-.69.71-1.274 1.335-1.648a3.032 3.032 0 012.079-.386 3.057 3.057 0 011.829 1.065 3.13 3.13 0 01.716 2c0 .487-.092.905-.275 1.266-.182.36-.431.62-.679.817-.194.156-.41.291-.581.398l-.096.06a2.507 2.507 0 00-.452.34.643.643 0 00-.172.292.75.75 0 01-1.499-.033c0-.163.035-.324.086-.479.08-.243.232-.543.515-.832.239-.243.505-.419.72-.554.044-.029.086-.056.126-.08.169-.106.296-.186.415-.282a.976.976 0 00.279-.323c.059-.117.113-.296.113-.59v-.002a1.63 1.63 0 00-.372-1.041c-.24-.29-.57-.481-.931-.544z" clip-rule="evenodd"/> <path d="M8 11a1 1 0 100 2h.007a1 1 0 100-2H8z"/> <path fill-rule="evenodd" d="M0 8a8 8 0 1116 0A8 8 0 010 8zm8-6.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" clip-rule="evenodd"/> </g> </g></svg>';
      
        let control = `
            Use the verb <b><i>"${origin}"</i></b> with the nouns:<br> ${nouns.join(", ")}<br><br>
             
            <span class="icon play-btn-1-${this.#el_exercise_control.id}">${icon_listen} (What are you doing now?) </span></br></br>
            <span class="icon help-btn-1-${this.#el_exercise_control.id}">${icon_help} </span> For example: <i>${question_1[1]}</i>
            <span class="text-span" id="clue-easy-1-${this.#el_exercise_control.id}-${this.#index_listen_and_write}"><b>${translate}</b> (для формы ${question_1[0]})</span></br></br>
            <span class="icon mic-btn-1-${this.#el_exercise_control.id}">${icon_mic} say </span></br><br>
            <textarea name="answer" id="answer-1-${this.#el_exercise_control.id}" style="width: 100%; min-height: 60px; resize: none;" placeholder="Write your answer in English. Use a browser extension to check grammar." lang="en" spellcheck="true" rows="4"></textarea></br>
            <audio id="recorded-audio-1-${this.#el_exercise_control.id}" controls style="display:none; width:100%;"></audio>
            <hr></br>
            <span class="icon play-btn-2-${this.#el_exercise_control.id}">${icon_listen} (What do you usually do every day?) </span></br></br>
            <span class="icon help-btn-2-${this.#el_exercise_control.id}">${icon_help} </span> For example: <i>${question_2[1]}</i>
            <span class="text-span" id="clue-easy-2-${this.#el_exercise_control.id}-${this.#index_listen_and_write}"><b>${translate}</b> (для формы ${question_2[0]})</span></br></br>
            <span class="icon mic-btn-2-${this.#el_exercise_control.id}">${icon_mic} say </span></br><br>
            <textarea name="answer" id="answer-2-${this.#el_exercise_control.id}" style="width: 100%; min-height: 60px; resize: none;" placeholder="Write your answer in English. Use a browser extension to check grammar." lang="en" spellcheck="true" rows="4"></textarea></br>
            <audio id="recorded-audio-2-${this.#el_exercise_control.id}" controls style="display:none; width:100%;"></audio>
            <hr></br>
            <span class="icon play-btn-3-${this.#el_exercise_control.id}">${icon_listen} (What did you do yesterday?) </span></br></br>
            <span class="icon help-btn-3-${this.#el_exercise_control.id}">${icon_help} </span> For example: <i>${question_3[1]}</i>
            <span class="text-span" id="clue-easy-3-${this.#el_exercise_control.id}-${this.#index_listen_and_write}"><b>${translate}</b> для формы (${question_3[0]})</span></br></br>
            <span class="icon mic-btn-3-${this.#el_exercise_control.id}">${icon_mic} say </span></br><br>
            <textarea name="answer" id="answer-3-${this.#el_exercise_control.id}" style="width: 100%; min-height: 60px; resize: none;" placeholder="Write your answer in English. Use a browser extension to check grammar." lang="en" spellcheck="true" rows="4"></textarea></br>
            <audio id="recorded-audio-3-${this.#el_exercise_control.id}" controls style="display:none; width:100%;"></audio>
            <hr></br>
            <span class="icon play-btn-4-${this.#el_exercise_control.id}">${icon_listen} (What are you going to do tomorrow?) </span></br></br>
            <span class="icon help-btn-4-${this.#el_exercise_control.id}">${icon_help} </span> For example: <i>${question_4[1]}</i>
            <span class="text-span" id="clue-easy-4-${this.#el_exercise_control.id}-${this.#index_listen_and_write}"><b>${translate}</b> для формы (${question_4[0]})</span></br></br>
            <span class="icon mic-btn-4-${this.#el_exercise_control.id}">${icon_mic} say </span></br><br>
            <textarea name="answer" id="answer-4-${this.#el_exercise_control.id}" style="width: 100%; min-height: 60px; resize: none;" placeholder="Write your answer in English. Use a browser extension to check grammar." lang="en" spellcheck="true" rows="4"></textarea></br>
            <audio id="recorded-audio-4-${this.#el_exercise_control.id}" controls style="display:none; width:100%;"></audio>
            <hr></br>
            <span class="icon play-btn-5-${this.#el_exercise_control.id}">${icon_listen} What are your plans for today?) </span></br></br>
            <span class="icon help-btn-5-${this.#el_exercise_control.id}">${icon_help} </span> For example: <i>${question_5[1]}</i>
            <span class="text-span" id="clue-easy-5-${this.#el_exercise_control.id}-${this.#index_listen_and_write}"><b>${translate}</b> для формы (${question_5[0]})</span></br></br>
            <span class="icon mic-btn-5-${this.#el_exercise_control.id}">${icon_mic} say </span></br><br>
            <textarea name="answer" id="answer-5-${this.#el_exercise_control.id}" style="width: 100%; min-height: 60px; resize: none;" placeholder="Write your answer in English. Use a browser extension to check grammar." lang="en" spellcheck="true" rows="4"></textarea></br>
            <audio id="recorded-audio-5-${this.#el_exercise_control.id}" controls style="display:none; width:100%;"></audio>
            </br>
            <span class="icon next-btn-${this.#el_exercise_control.id}">${icon_next} next </span></br></br>
            `;
        
        this.#el_exercise_control.innerHTML = `<p>${control}</p>`;
         
        // Each Record only receives its generated <audio> element.
        for (let n = 1; n <= 5; n++) {
            const audio = this.#el_exercise_control.querySelector(
                `#recorded-audio-${n}-${this.#el_exercise_control.id}`
            );
            this.#records.push(new Record(audio));
        }

        this.#el_exercise_control.querySelector(`.next-btn-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            this.nextWord();
        });

        this.#el_exercise_control.querySelector(`.play-btn-1-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            let s = `What are you doing now? Use the word - ${origin}.`
            this.playSentence(s, 1);
        });
        this.#el_exercise_control.querySelector(`.help-btn-1-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           this.showClue(`clue-easy-1-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`);
        });
        this.#el_exercise_control.querySelector(`.mic-btn-1-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            this.#records.forEach((record, index) => {
                if (index !== 0) record.stop();
            });
            this.#records[0].start();
            this.micOn(e.target, null, 1);
        });
        this.#el_exercise_control.querySelector(`#answer-1-${this.#el_exercise_control.id}`).addEventListener('input', function(e) {
        }.bind(this));
        this.#el_exercise_control.querySelector(`#answer-1-${this.#el_exercise_control.id}`).addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));



        this.#el_exercise_control.querySelector(`.play-btn-2-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            let s = `What do you usually do every day? Use the word - ${origin}.`
            this.playSentence(s, 2);
        });
        this.#el_exercise_control.querySelector(`.help-btn-2-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           this.showClue(`clue-easy-2-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`);
        });
        this.#el_exercise_control.querySelector(`.mic-btn-2-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
           // Stop any other recording; current one ends automatically on silence.
            this.#records.forEach((record, index) => {
                if (index !== 1) record.stop();
            });
            this.#records[1].start();
            this.micOn(e.target, null, 2);
        });
        this.#el_exercise_control.querySelector(`#answer-2-${this.#el_exercise_control.id}`).addEventListener('input', function(e) {
        }.bind(this));
        this.#el_exercise_control.querySelector(`#answer-2-${this.#el_exercise_control.id}`).addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));



        this.#el_exercise_control.querySelector(`.play-btn-3-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            let s = `What did you do yesterday? Use the word - ${origin}.`
            this.playSentence(s, 3);
        });
        this.#el_exercise_control.querySelector(`.help-btn-3-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           this.showClue(`clue-easy-3-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`); 
        });
        this.#el_exercise_control.querySelector(`.mic-btn-3-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            // Stop any other recording; current one ends automatically on silence.
            this.#records.forEach((record, index) => {
                if (index !== 2) record.stop();
            });
            this.#records[2].start();
            this.micOn(e.target, null, 3);
        });
        this.#el_exercise_control.querySelector(`#answer-3-${this.#el_exercise_control.id}`).addEventListener('input', function(e) {
        }.bind(this));
        this.#el_exercise_control.querySelector(`#answer-3-${this.#el_exercise_control.id}`).addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));



        this.#el_exercise_control.querySelector(`.play-btn-4-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            let s = `What are you going to do tomorrow? Use the word - ${origin}.`
            this.playSentence(s, 4);
        });
        this.#el_exercise_control.querySelector(`.help-btn-4-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           this.showClue(`clue-easy-4-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`); 
        });
        this.#el_exercise_control.querySelector(`.mic-btn-4-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            // Stop any other recording; current one ends automatically on silence.
            this.#records.forEach((record, index) => {
                if (index !== 3) record.stop();
            });
            this.#records[3].start();
            this.micOn(e.target, null, 4);
        });
        this.#el_exercise_control.querySelector(`#answer-4-${this.#el_exercise_control.id}`).addEventListener('input', function(e) {
        }.bind(this));
        this.#el_exercise_control.querySelector(`#answer-4-${this.#el_exercise_control.id}`).addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));


        this.#el_exercise_control.querySelector(`.play-btn-5-${this.#el_exercise_control.id}`).addEventListener('click', () => {
            let s = `What are your plans for today? Use the word - ${origin}.`
            this.playSentence(s, 5);
        });
        this.#el_exercise_control.querySelector(`.help-btn-5-${this.#el_exercise_control.id}`).addEventListener('click', () => {
           this.showClue(`clue-easy-5-${this.#el_exercise_control.id}-${this.#index_listen_and_write}`); 
        });
        this.#el_exercise_control.querySelector(`.mic-btn-5-${this.#el_exercise_control.id}`).addEventListener('click', (e) => {
            // Stop any other recording; current one ends automatically on silence.
            this.#records.forEach((record, index) => {
                if (index !== 4) record.stop();
            });
            this.#records[4].start();
            this.micOn(e.target, null, 5);
        });
        this.#el_exercise_control.querySelector(`#answer-5-${this.#el_exercise_control.id}`).addEventListener('input', function(e) {
        }.bind(this));
        this.#el_exercise_control.querySelector(`#answer-5-${this.#el_exercise_control.id}`).addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));        

         // TODO: убрать стартовый шум включения микрофона
        if (!PracticeYourPlans.#microphoneInitialized) {
            PracticeYourPlans.#microphoneInitialized = true;
            const record = this.#records[0];
            const button = this.#el_exercise_control.querySelector(
                `.mic-btn-1-${this.#el_exercise_control.id}`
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

    showClue(id) {
        var el = document.getElementById(id);
        el.style.visibility = "visible"; 

        setTimeout(function() {
            el.style.visibility = "hidden";
        }, 5000);
    }

    playSentence(sentence, question_number=1){
        this.speak(sentence, question_number);
    }

    textNormalize(input) {
        return textNormalize(input);
    }

    nextWord(){
        this.genExercisesListenAndWrite();
    }

 
 
}

