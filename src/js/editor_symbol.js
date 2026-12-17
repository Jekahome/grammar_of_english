

class EditorSymbol { 
    #elEditorText = null;
    #callback = null;
    #callback_practice = null;
    #currentText = '';
    #id = 'editor_symbol'
    #elProgressBar = null;
    #elProgressText = null;

    constructor({callback}) {
        this.#callback = callback;
        this.#id = this.#id + `_${crypto.randomUUID()}`;
    }
    get inputElement() { return this.#elEditorText; }

    attachCallback(callback_practice){
        this.#callback_practice = callback_practice;
    }

    userCallback(){
        let result = this.#callback(this.#elEditorText.value);

        if (result){
            this.#elEditorText.classList.remove('on');
            this.#elEditorText.classList.remove('error');
            this.#elEditorText.classList.add('on');
        }else {
            this.#elEditorText.classList.remove('error');
            this.#elEditorText.classList.remove('on');
            this.#elEditorText.classList.add('error');
        }
        if (typeof LanguageSkills !== "undefined") LanguageSkills.noteInputResult(this.#elEditorText, result);
        if (this.#callback_practice){
            this.#callback_practice(result);
        }
    }

    clearEditor() {
        this.#elEditorText.value = '';
        if (typeof LanguageSkills !== 'undefined') LanguageSkills.clearInput(this.#elEditorText);
        this.#currentText = '';
        this.#elEditorText.classList.remove('on', 'error');
        this.#elEditorText.focus();
    }

    // проверки допустимых символов
    isAllowedChar(char) {
        // Английские буквы (a-z, A-Z), знаки пунктуации, пробел, перенос строки
        const allowedPattern = /^[a-zA-Z0-9\s\n. ,!?'()\-]$/;
        return allowedPattern.test(char);
    }

    isAllowedSentence(sentence) {
        // Английские буквы, цифры, знаки пунктуации, пробелы, переносы строк
        const allowedPattern = /^[a-zA-Z0-9\s\n.,!?'()\-]+$/;
        return allowedPattern.test(sentence);
    }

    setRecognition(text){
        if (text && this.isAllowedSentence(text)) {
            this.#currentText = text;
            if (typeof LanguageSkills !== "undefined") LanguageSkills.markSpeech(this.#elEditorText, text);
            this.renderText(this.#currentText);
                
        } else {
            console.log('Недопустимый символ:',  text);
        }
    }
    renderText(text) {
        // Очищаем редактор
        this.#elEditorText.value = '';
        this.#elEditorText.value = text;
        this.userCallback();
    }

    createListenAndWrite(container) {
        
        // Создаем div с классом editor-container
        const editorContainer = document.createElement('div');
        editorContainer.className = 'editor-container';

        // Создаем редактор
        const elEditorText = document.createElement('textarea');
        elEditorText.id = this.#id;
        elEditorText.className = 'editor_symbol font-HYWenHei';
        elEditorText.spellcheck = true;
        elEditorText.lang = 'en';
        elEditorText.rows = 1;

        editorContainer.appendChild(elEditorText);

        // Собираем структуру
        // Progress bar
        const progressContainer = document.createElement('div');
        progressContainer.className = 'practice-progress';

        const progressTrack = document.createElement('div');
        progressTrack.className = 'practice-progress-track';

        this.#elProgressBar = document.createElement('div');
        this.#elProgressBar.className = 'practice-progress-bar';

        this.#elProgressText = document.createElement('div');
        this.#elProgressText.className = 'practice-progress-text';
        this.#elProgressText.textContent = '0%';

        progressTrack.appendChild(this.#elProgressBar);
        progressContainer.appendChild(progressTrack);
        progressContainer.appendChild(this.#elProgressText);

        editorContainer.appendChild(progressContainer);
        container.appendChild(editorContainer);

        elEditorText.addEventListener('input', function(e) {
            this.userCallback();
        }.bind(this));

        // Обработка вставки текста
        elEditorText.addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));

        this.#elEditorText = elEditorText;
    }

    /*createListenAndWrite(container) {
          
        // Создаем div с классом editor-container
        const editorContainer = document.createElement('div');
        editorContainer.className = 'editor-container';
        
        // Создаем редактор
        const elEditorText = document.createElement('input');
        elEditorText.type = "text";
        elEditorText.id = this.#id;
        elEditorText.className = 'editor_symbol font-HYWenHei';
        elEditorText.contentEditable = 'true';
        elEditorText.spellcheck = 'true';
        
        // Собираем структуру
        editorContainer.appendChild(elEditorText);
      
        container.appendChild(editorContainer);

        elEditorText.addEventListener('input', function(e) {
           this.userCallback();
        }.bind(this));

        // Обработка вставки текста
        elEditorText.addEventListener('paste', function(e) {
            e.preventDefault();
            console.log("you need write");
        }.bind(this));

       this.#elEditorText = elEditorText;//document.getElementById(this.#id);
    }*/

   setProgress(completed, total) {
        const percent = total > 0
            ? Math.floor(completed / total * 100)
            : 0;

        this.#elProgressBar.style.width = `${percent}%`;
        this.#elProgressText.textContent = `${percent}% (${completed}/${total})`;
    }
}
 