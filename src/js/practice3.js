'use strict';

class Practice3 {
    #editor_voice = null;
    #editor_symbol = null;
    #record = null;
    #activityCredited = false;
    #skills = null;
    current_index_data = 0;
    current_index_inner_data = 0;
    recognition_timer = null;
    input_timer = null;
    check_id = 0;

    el_make_control = null;
    el_input = null;
    el_make_result = null;
    data = [];
    user_rules_callback = null;

    constructor({el_picture, el_result, el_control, data, user_rules_callback}){
        this.data = data;

        const isGithubIO = window.location.hostname.includes('github.io');
        if (isGithubIO) {
            this.data = this.data.map(([url, content]) => {
                return [`/grammar_of_english${url}`, content];
            });
        }

        this.el_make_control = el_control;
        this.el_make_result = el_result;

        this.current_index_data = 0;
        this.recognition_timer = null;
        this.input_timer = null;

        this.user_rules_callback = user_rules_callback;

        this.#editor_voice = new EditorVoice({callback: (result) => this.recognition(result)});
        this.buildInterface(el_picture);
    }
    callback(result){
        console.log(`result=${result}`)
    }

    recognition(recognition){
        console.log(`recognition=${recognition}`);
        if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.el_input.value = this.capitalize(recognition) + '.';
            LanguageSkills.markSpeech(this.el_input);
            this.el_input.dispatchEvent(new Event('input'));
            this.recognition_timer = null;
        }, 500);
    }

    buildInterface(el_picture){

        this.el_make_picture = document.createElement('img');
        this.el_make_picture.id = "practice3-carousel-img"
        this.el_make_picture.src = this.data[0][0];
        el_picture.appendChild(this.el_make_picture);
 
        let control = `
            <span class="icon play-btn" data-action="play"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" data-d-component="icon" style="color: var(--color-text-secondary); font-size: 16px;"><path d="M4 15.8333V17.1667C4 18.4553 5.04467 19.5 6.33333 19.5C6.70152 19.5 7 19.2015 7 18.8333V14.1667C7 13.7985 6.70152 13.5 6.33333 13.5C5.04467 13.5 4 14.5447 4 15.8333ZM2 12.5C2 6.97715 6.47715 2.5 12 2.5C17.5228 2.5 22 6.97715 22 12.5V17.1667C22 19.5599 20.0599 21.5 17.6667 21.5C16.1939 21.5 15 20.3061 15 18.8333V14.1667C15 12.6939 16.1939 11.5 17.6667 11.5C18.523 11.5 19.3214 11.7484 19.9936 12.1771C19.8242 7.90854 16.3101 4.5 12 4.5C7.68986 4.5 4.17583 7.90854 4.0064 12.1771C4.6786 11.7484 5.47696 11.5 6.33333 11.5C7.80609 11.5 9 12.6939 9 14.1667V18.8333C9 20.3061 7.80609 21.5 6.33333 21.5C3.9401 21.5 2 19.5599 2 17.1667V12.5ZM20 15.8333C20 14.5447 18.9553 13.5 17.6667 13.5C17.2985 13.5 17 13.7985 17 14.1667V18.8333C17 19.2015 17.2985 19.5 17.6667 19.5C18.9553 19.5 20 18.4553 20 17.1667V15.8333Z" fill="currentColor"></path></svg>
             listen </span></br></br>
            <span class="icon help-btn" data-action="help">${g_icons.help} help</span>
            <span id="make-help-${this.el_make_control.id}"></span>
            <span class="text-span" id="clue-medium-${this.el_make_control.id}"></span></br></br>
            <span class="icon next-btn" data-action="next">${g_icons.next} next </span></br></br>
            <span class="icon mic-btn" id="mic-${this.el_make_control.id}" data-action="mic">${g_icons.mic} say </span></br><br>
        `;
        this.el_make_control.innerHTML = `<p>${control}</p>`;

        this.el_make_control.onclick = (e) => {
            const target = e.target.closest('.icon');
            if (!target) return;

            const action = target.dataset.action;

            // Вызываем методы класса в зависимости от action
            if (action === 'play') this.playSentence();
            if (action === 'help') this.showClue();
            if (action === 'next') this.nextSentence();
            if (action === 'mic')  this.micOn();
        };

        this.el_input = document.createElement('textarea');
        this.el_input.id = `input_${this.el_make_control.id}`;
        this.el_input.className = 'grammar-input font-HYWenHei';
        this.el_input.rows = 2;
        this.el_input.cols = 80;
        this.el_make_result.appendChild(this.el_input);

        // Плеер для записи произношения: Record получает только элемент <audio>.
        this.el_recorded_audio = document.createElement('audio');
        this.el_recorded_audio.id = `recorded-audio-${this.el_make_control.id}`;
        this.el_recorded_audio.controls = true;
        this.el_recorded_audio.style.display = 'none';
        this.el_recorded_audio.style.width = '100%';
        this.el_make_result.appendChild(this.el_recorded_audio);
        this.#record = new Record(this.el_recorded_audio);

        this.el_result_list = document.createElement('ul');
        this.el_result_list.id = `result_${this.el_make_result.id}`;
        this.el_result_list.className = 'grammar-error-list';
        this.el_make_result.appendChild(this.el_result_list);

        this.el_make_help = document.getElementById(`make-help-${this.el_make_control.id}`);
        this.el_make_clue = document.getElementById(`clue-medium-${this.el_make_control.id}`);
        this.el_make_mic = document.getElementById(`mic-${this.el_make_control.id}`);

        this.bindInput();
        this.nextSentence();
    }
    micOn(){
        this.el_input.value = '';
        this.el_result_list.classList.remove('success-result');
        this.el_result_list.innerHTML = '';
        // Запись автоматически завершается после паузы в речи.
        this.#record.start();
        this.#editor_voice.micOn(this.el_make_mic);
    }
    capitalize(s) {
        return s ? s[0].toUpperCase() + s.slice(1) : s;
    }
    speak(sentence){
        this.#editor_voice.speak(sentence);
    }
    playSentence(){
        this.speak(this.getTask());
    }
    getTask(){
        return `(`+this.data[this.current_index_data][1][this.current_index_inner_data][0].join(", ") +`)`;
    }
    getClue(){
        return this.data[this.current_index_data][1][this.current_index_inner_data][1];
    }
    getImage(){
        return this.data[this.current_index_data][0];
    }
    showClue(){
        // TODO: there is no reason to keep the logic of showing the tooltip in EditorVoice
        showClue(`clue-medium-${this.el_make_control.id}`); // from EditorVoice
    }
    nextSentence(){
        // Освободить микрофон и предыдущую запись, затем подготовить новую.
        if (this.#record) {
            this.#record.destroy();
        }
        this.el_recorded_audio.style.display = 'none';
        this.#record = new Record(this.el_recorded_audio);

        this.check_id++;
        this.#activityCredited = false;
        clearTimeout(this.recognition_timer);
        clearTimeout(this.input_timer);
        this.el_input.value = '';
        this.el_result_list.classList.remove('success-result');
        this.el_result_list.innerHTML = '';
        this.current_index_data += 1;
        if (this.current_index_data >= this.data.length){
            this.current_index_data = 0;
        }
        this.current_index_inner_data = Math.floor(Math.random() * this.data[this.current_index_data][1].length);

        this.el_make_help.innerHTML = this.getTask();
        this.el_make_clue.innerHTML = this.getClue();
        this.el_make_picture.src = this.getImage();
        this.#skills = LanguageSkills.begin({field: this.el_input,
            prompt: () => LanguageSkills.visible(this.el_make_help) || LanguageSkills.visible(this.el_make_clue)});
    }

    bindInput() {
        let idleTimer = null;
        let punctuationTimer = null;

        this.el_input.addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        });

        this.el_input.addEventListener('input', () => {
            const taskVersion = ++this.check_id;
            clearTimeout(this.input_timer);
            clearTimeout(idleTimer);
            clearTimeout(punctuationTimer);

            const text = this.capitalize(this.el_input.value.trim());

            if (text === "") return;

            this.input_timer = setTimeout(() => {
                if (/[.!?]$/.test(text)) {
                    punctuationTimer = setTimeout(() => {
                        clearTimeout(idleTimer);
                        if (taskVersion === this.check_id) this.checkInput(text);
                    }, 500);
                } else {
                    idleTimer = setTimeout(() => {
                        if (taskVersion === this.check_id) this.checkInput(text);
                    }, 1000);
                }

                this.input_timer = null;
            }, 500);
        });
    }

    async checkInput(text) {
        const checkId = ++this.check_id;

        const result = await window.grammarChecker.checkGrammar(text);

        // Если после начала проверки текст изменился,
        // не показываем устаревший результат.
        if (checkId !== this.check_id) return;

        // Дополнительно проверяем актуальное содержимое поля.
        if (text !== this.capitalize(this.el_input.value.trim())) return;

        this.checkUserRules(text, result ?? []);
    }

    checkUserRules(input, result=[]){
        this.el_result_list.classList.remove('success-result');
        if (result.length == 0){
            const [imagePath, exercises] = this.data[this.current_index_data];
            const requiredWords = exercises[this.current_index_inner_data][0];
            // Получаем местоимение из имени файла картинки: she.png -> she
            const pronoun = imagePath
                .split('/')
                .pop()
                .replace(/\.[^.]+$/, '')
                .toLowerCase();
            const result_user_rules = this.user_rules_callback(input, requiredWords, pronoun);


            if (result_user_rules.length !== 0){
                this.el_result_list.innerHTML = '';
                result_user_rules.forEach(obj => {
                    const item = document.createElement('LI');
                    item.textContent = obj.msg;
                    this.el_result_list.appendChild(item);
                });
            }else{
                this.el_result_list.innerHTML = `<li>Successfully</li>`;
                this.el_result_list.classList.add('success-result');
                if (!this.#activityCredited) {
                    this.#activityCredited = true;
                    if (typeof DailyActivity !== "undefined") {
                        DailyActivity.addGrammar();
                        this.#skills?.complete();
                    }
                }
                /*setTimeout(async () => {
                    this.nextSentence();
                }, 500);*/
            }
        }else{
            this.el_result_list.innerHTML = '';
            result.forEach(obj => {
                const item = document.createElement('LI');
                item.textContent = obj.msg;
                this.el_result_list.appendChild(item);
            });
        }
    }

}