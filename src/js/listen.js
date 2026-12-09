'use strict';
 
class Listen { 
    #subsDiv = null;
    #audio = null;
    #showLevel = true;
    #showLevelOther = true;
    #pageSize = 10;
    #timer_css_editor = null;
    #mode = "auto";// auto, manual
    #manualBtnNext = null;  
    #manualBtnRepeat = null;
    #manualBtnReplay = null;
    #manualBtnRecordMic = null;
    #manualBtnRecordSave = null;
    #manualInputRecord  = null;
    #manualRecordedAudio = null;
    subtitleTimeInfo = null;
    #editor_voice = null;
    recognition_timer = null;
    #record = null;
    static #microphoneInitialized = false;
    #savedRecordings = new Map();
    #downloadBtn = null;
    #manualControls = null;
  
    subs = [];
    index = 0;
    page = -1;
    wordsLevel = [];
    textRaw = "";

    constructor({container, path_sub, path_audio, pageSize = 10}) {
        
        const isGithub = window.location.hostname.includes('github.io');
        const url = isGithub
            ? 'https://raw.githubusercontent.com/Jekahome/grammar_of_english_audio/main'
            : '/local_audio';
        // TODO: ссылка на папку local_audio должна быть в папке генерации mdbook т.е. в /book    
        // ln -sfn ../../grammar_of_english_audio src/local_audio
        
        const audio = `${url}${path_audio}`;
        const subtitles = (isGithub ? '/grammar_of_english' : '') + path_sub;

        this.subs = [];
        this.index = -1;
        this.page = -1;
        this.#pageSize = pageSize;
        this.wordsLevel = [];
        this.textRaw = "";

        const container_complexity = document.createElement('div');
        container_complexity.id="listen-complexity";     
        container.appendChild(container_complexity);
        const br = document.createElement('br');
        container.appendChild(br);
        
        this.recognition_timer = null;
        this.#editor_voice = new EditorVoice({callback: (result, id) => this.recognition(result, id)});
        
        this.createAudioSettings(container, audio);
        this.init();
        this.loadVTT(subtitles).then(e=>{
            const container_complexity = document.getElementById('listen-complexity');
            this.renderComplexity(container_complexity);
        });
    }
 
    init() {
        if (!this.#audio || !this.#subsDiv) {
            console.error("Listen: Элементы не найдены");
            return;
        }
        this.#audio.addEventListener('timeupdate', () => this.update());
        this.#audio.addEventListener('seeked', () => {
            const t = this.#audio.currentTime;
            const newIndex = this.subs.findIndex(
                s => t >= s.start && t < s.end
            );
            if (newIndex !== -1) {
                this.index = newIndex;
                this.updateBody();
            }
        });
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

    setRecognition(recognition) {
        document.getElementById('listen-manual-input-record').value = recognition;
    }

    micOn(micEl, id) {
        // Audio is recorded independently and stops automatically after silence.
        this.#record.start();
        this.#editor_voice.micOn(micEl, id);
    }

    async loadVTT(url) {
        this.subs = await this.parseVTT(url);
        this.wordsLevel = getAllWordsLevels(this.textRaw);
        this.page = -1; // Сброс страницы при новой загрузке
        this.drawPage();
    }
 
    update() {
        const t = this.#audio.currentTime;
        if (this.#mode === "manual") {
            const current = this.subs[this.index];
            if (current && t >= current.end) {
                this.#audio.pause();
                this.#audio.currentTime = current.end;
            }
            return;
        }
        const newIndex = this.subs.findIndex(
            s => t >= s.start && t < s.end
        );
        if (newIndex === -1 || newIndex === this.index) return;
        this.index = newIndex;
        this.updateBody();
        this.updateSubtitleTimeInfo();
    }

    updateBody(){
        const newPage = Math.floor(this.index / this.#pageSize);
        if (newPage !== this.page) {
            this.page = newPage;
            this.drawPage();
        }
        this.highlight();
        this.updateSubtitleTimeInfo();
    } 

    drawPage() {
        const start = this.page === -1 ? 0 : this.page * this.#pageSize;
        const end = start + this.#pageSize;

        let html = "";
        for (let i = start; i < end; i++) {
            let text = this.subs[i] ? this.subs[i].text : "";
            if (!text.length){continue}
            if (this.#showLevel){
                text = this.highlightLevels(text);
            }
            // Используем data-аттрибут вместо динамического ID для чистоты
            html += `<div class="listen-line" data-index="${i}">${text}</div>`;
        }

        this.#subsDiv.innerHTML = html;
        if (this.index !== -1) this.highlight();
    }

    highlightLevels(text) {
        const levelMap = {
            listen_a1: new Set(this.wordsLevel.show_a1),
            listen_a2: new Set(this.wordsLevel.show_a2),
            listen_b1: new Set(this.wordsLevel.show_b1),
            listen_b2: new Set(this.wordsLevel.show_b2),
            listen_c1: new Set(this.wordsLevel.show_c1),
            listen_c2: new Set(this.wordsLevel.show_c2),
            listen_other: new Set()
        };        
        if (this.#showLevelOther == true){
            levelMap.listen_other = new Set(this.wordsLevel.show_other);
        }
        const words = text.split(/\s+/);
        return words.map(word => {
            const classes = [];
            for (const level in levelMap) {
                if (levelMap[level].has(word)) {
                    classes.push(level);
                }
            }
            if (classes.length) {
                return `<span class="${classes.join(" ")}">${word}</span>`;
            }
            return word;
        }).join(" ");
    }

    highlight() {
        const lines = this.#subsDiv.querySelectorAll(".listen-line");
        lines.forEach(el => {
            const lineIndex = parseInt(el.getAttribute("data-index"));
            el.classList.toggle("listen-active", lineIndex === this.index);
        });
    }

    async parseVTT(url) {
        const res = await fetch(url);
        const text = await res.text();
        const lines = text.split(/\r?\n/);
        const subs = [];
        let i = 0;

        const timeRegex = /(?:(\d+):)?(\d+):(\d+\.\d+)\s*-->\s*(?:(\d+):)?(\d+):(\d+\.\d+)/;

        while (i < lines.length) {
            let line = lines[i].trim();
            if (!line || /^\d+$/.test(line) || line === "WEBVTT") {
                i++;
                continue;
            }

            const match = line.match(timeRegex);
            if (match) {
                const start = (parseInt(match[1] || 0) * 3600) + (parseInt(match[2]) * 60) + parseFloat(match[3]);
                const end = (parseInt(match[4] || 0) * 3600) + (parseInt(match[5]) * 60) + parseFloat(match[6]);

                let textLines = [];
                i++;
                while (i < lines.length && lines[i].trim() !== "" && !timeRegex.test(lines[i])) {
                    textLines.push(lines[i].trim());
                    i++;
                }
                subs.push({ start, end, text: textLines.join(" ") });
                if (this.#showLevel){
                    this.textRaw = this.textRaw + " " + textLines;
                }
            } else {
                i++;
            }
        }
        return subs;
    }

    createAudioSettings(container, path_audio) {
          
        const listen_subs = document.createElement('div');
        listen_subs.id="listen-subs";
        
        this.#subsDiv = listen_subs;

        // 1. Создаем Audio
        {
            const listen_audio = document.createElement('audio');
            listen_audio.id = 'listen-audio';
            listen_audio.preload="none";
            listen_audio.controls = true;
            listen_audio.style.width = '100%';
            
            const source = document.createElement('source');
            
            source.src = path_audio;
            source.type = 'audio/ogg; codecs=opus';
            
            listen_audio.appendChild(source);
 
            container.appendChild(listen_audio);
            this.#audio = listen_audio;
        }

        // 2. Создаем Details (Settings)
        const details = document.createElement('details');
        
        const summary = document.createElement('summary');
        summary.textContent = 'settings';
        details.appendChild(summary);

        const ul = document.createElement('ul');

        // Лист 1: Checkbox
        const li1 = document.createElement('li');
        li1.innerHTML = `
            <label>
                <input type="checkbox" id="listen-show-level">
                Show words level
            </label>
        `;


        ul.appendChild(li1);
        {
            const ul_inner = document.createElement('ul');
            const li1_inner = document.createElement('li');
            li1_inner.innerHTML = `<span class="listen_a2" style="font-size:34px"> A2</span>, \
            <span class="listen_b1" style="font-size:34px"> B1</span>, \
            <span class="listen_b2" style="font-size:34px"> B2</span>, \
            <span class="listen_c1" style="font-size:34px"> C1</span>, \
            <span class="listen_c2" style="font-size:34px"> C2</span>, \
            `;

            const li1_inner_2 = document.createElement('li');
            li1_inner_2.innerHTML = `
            <label>
                <input type="checkbox" checked="true" id="listen-show-level-other">
                <span class="listen_other" style="font-size:34px"> Other</span>
            </label>
            `;

            ul_inner.appendChild(li1_inner);
            ul_inner.appendChild(li1_inner_2);
  
          ul.appendChild(ul_inner);
        }
 
        // Лист 2: Range Input
        const li2 = document.createElement('li');
        li2.innerHTML = `
            <label for="pageSize">Number of sentences displayed on the page:</label>
            <input type="range" id="pageSize" name="pageSize" min="2" max="12" value="10">
            <span id="pageSizeValue">10</span>
        `;
        ul.appendChild(li2);

        //===========================================
        {
            const li4 = document.createElement('li');
            li4.innerHTML = "Listening mode";

            const ul_inner = document.createElement('ul');
            const li1_inner1 = document.createElement('li');
            li1_inner1.innerHTML = `
            <label>
                <input type="radio" name="mode" checked="true" id="listen-mode-auto"> Auto
            </label>
            `;
            ul_inner.appendChild(li1_inner1);

            const li1_inner2 = document.createElement('li');
            li1_inner2.innerHTML = `
            <label>
                <input type="radio" name="mode" id="listen-mode-manual"> Manual
            </label>
            `;
            ul_inner.appendChild(li1_inner2);

            const li1_inner3 = document.createElement('li');
            li1_inner3.innerHTML = `
            <label>
                <input type="radio" name="mode" id="listen-mode-manual-record"> Manual with record
            </label>
            `;
            ul_inner.appendChild(li1_inner3);

            li4.appendChild(ul_inner);
            ul.appendChild(li4);
        }
        //===========================================
    
        // Лист 3: Textarea
        const li3 = document.createElement('li');
        li3.innerHTML = `
            Subtitle styles:<br>
            <textarea id="listen-css-editor" rows="10" cols="50" placeholder="css for subtitles"></textarea>
        `;
        ul.appendChild(li3);

        details.appendChild(ul);
        details.appendChild(document.createElement('hr'));
        details.appendChild(document.createElement('br'));

        // Вставляем все в контейнер
        container.appendChild(document.createElement('br'));
        container.appendChild(details);

        // 3. Добавляем логику (Events)
        const range = details.querySelector('#pageSize');
        const rangeValue = details.querySelector('#pageSizeValue');
        range.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            rangeValue.textContent = val;
            this.#pageSize = val; 
            this.page = -1;       // Сброс индекса страницы
            this.drawPage();      // Перерисовываем страницу полностью
        });

       const listen_css_editor = details.querySelector('#listen-css-editor');
       listen_css_editor.value = `/* css for subtitles */
#listen-subs {
    margin-top: 30px;
    font-size: 34px;
    line-height: 1.7;
    text-align: center;
}`;

        const listen_show_level = details.querySelector('#listen-show-level');
        listen_show_level.checked = this.#showLevel;
        listen_show_level.addEventListener('change', (e) => {
            this.#showLevel = e.target.checked;
            this.page = -1; // Сброс страницы при новой загрузке
            this.drawPage();
        });
        this.#showLevel = listen_show_level.checked;


        const listen_show_level_other = details.querySelector('#listen-show-level-other');
        listen_show_level_other.checked = this.#showLevelOther;
        listen_show_level_other.addEventListener('change', (e) => {
            this.#showLevelOther = e.target.checked;
            this.page = -1; // Сброс страницы при новой загрузке
            this.drawPage();
        });
        
        //===========================================
        const listen_mode_auto = details.querySelector('#listen-mode-auto');
        const listen_mode_manual = details.querySelector('#listen-mode-manual');
        const listen_mode_manual_record = details.querySelector('#listen-mode-manual-record');

        listen_mode_auto.addEventListener('change', (e) => {
            if (e.target.checked) { 
                this.#mode = "auto"; 
                this.#manualBtnNext.style.display = 'none'; 
                this.#manualBtnRepeat.style.display = 'none'; 
                this.#manualBtnReplay.style.display = 'none';
                this.#manualBtnRecordMic.style.display = 'none';
                this.#manualBtnRecordSave.style.display = 'none';
                this.#downloadBtn.style.display = 'none';
                this.#manualInputRecord.style.display = 'none';
                this.#manualRecordedAudio.style.display = 'none';
                this.#manualControls.style.cssText = '';
            }
        });
        listen_mode_manual.addEventListener('change', (e) => {
            if (e.target.checked) { 
                this.#mode = "manual"; 
                this.#manualBtnNext.style.display = ''; 
                this.#manualBtnRepeat.style.display = ''; 
                this.#manualBtnReplay.style.display = '';
                this.subtitleTimeInfo.style.display = '';
                this.#manualBtnRecordMic.style.display = 'none';
                this.#manualBtnRecordSave.style.display = 'none';
                this.#downloadBtn.style.display = 'none';
                this.#manualInputRecord.style.display = 'none';
                this.#manualRecordedAudio.style.display = 'none';
                this.#manualControls.style.cssText = `
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                `;
            }
        });
        listen_mode_manual_record.addEventListener('change', (e) => {
            if (e.target.checked) { 
                this.#mode = "manual"; 
                this.#manualBtnNext.style.display = ''; 
                this.#manualBtnRepeat.style.display = ''; 
                this.#manualBtnReplay.style.display = '';
                this.subtitleTimeInfo.style.display = '';
                this.#manualBtnRecordMic.style.display = '';
                this.#manualBtnRecordSave.style.display = '';
                this.#downloadBtn.style.display = '';
                this.#manualInputRecord.style.display = '';
                this.#manualRecordedAudio.style.display = '';
                this.#manualControls.style.cssText = `
                    display: flex;
                    align-items: center;
                    justify-content: flex-start;
                    gap: 4px;
                    width: 100%;
                    margin: 8px 0;
                `;

                if (!Listen.#microphoneInitialized) {
                    Listen.#microphoneInitialized = true;

                    const record = this.#record;
                    const button = this.#manualBtnRecordMic;

                    // TODO: убрать стартовый шум включения микрофона
                    record.discardRecording = true;
                    button.click();
                    setTimeout(() => {
                        button.click();
                        record.stop();
                        record.discardRecording = false;
                    }, 500);
                }
            }
        });


        this.#manualControls = document.createElement('div');
        this.#manualControls.id = 'listen-manual-controls';
        container.appendChild(this.#manualControls);

        
        const manualBtnRepeat = document.createElement('button');
        manualBtnRepeat.textContent = '< Prev';
        manualBtnRepeat.id = 'listen-manual-repeat';
        manualBtnRepeat.className = 'control-manual-btn';
        manualBtnRepeat.style.display = 'none';
        manualBtnRepeat.addEventListener('click', () => {
            if (!this.subs.length) return;

            if (this.#record) {
                this.#record.destroy();
                this.#record = null;
            }
            if (this.recognition_timer) {
                clearTimeout(this.recognition_timer);
                this.recognition_timer = null;
            }
            this.#record = new Record(this.#manualRecordedAudio);

            this.index = Math.max(0, this.index - 1);

            this.#audio.pause();
            this.#audio.currentTime = this.subs[this.index].start;

            this.updateBody();
            this.#audio.play();
        });
        this.#manualControls.appendChild(manualBtnRepeat);
        this.#manualBtnRepeat = manualBtnRepeat;


        const manualBtnReplay = document.createElement('button');
        manualBtnReplay.textContent = '↻ Repeat';
        manualBtnReplay.id = 'listen-manual-replay';
        manualBtnReplay.className = 'control-manual-btn';
        manualBtnReplay.style.display = 'none';

        manualBtnReplay.addEventListener('click', () => {
            const current = this.subs[this.index];
            if (!current) return;

            this.#audio.pause();
            this.#audio.currentTime = current.start;
            this.#audio.play();
        });
        this.#manualControls.appendChild(manualBtnReplay);
        this.#manualBtnReplay = manualBtnReplay;

        document.addEventListener('keydown', (event) => {
            if (event.code !== 'ArrowUp' && event.code !== 'ArrowDown') return;
            if (event.repeat) return;

            if (
                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLTextAreaElement ||
                event.target.isContentEditable
            ) {
                return;
            }

            event.preventDefault();
            manualBtnReplay.click();
        });


        const manualBtnNext = document.createElement('button');
        manualBtnNext.textContent = 'Next >';
        manualBtnNext.id = 'listen-manual-next';
        manualBtnNext.className = 'control-manual-btn';
        manualBtnNext.style.display = 'none';
        manualBtnNext.addEventListener('click', () => {
            if (!this.subs.length) return;

            if (this.#record) {
                this.#record.destroy();
                this.#record = null;
            }
            if (this.recognition_timer) {
                clearTimeout(this.recognition_timer);
                this.recognition_timer = null;
            }
            
            this.#record = new Record(this.#manualRecordedAudio);

            this.index = Math.min(
                this.subs.length - 1,
                this.index + 1
            );

            this.#audio.pause();
            this.#audio.currentTime = this.subs[this.index].start;

            this.updateBody();
            this.#audio.play();
        });
        this.#manualControls.appendChild(manualBtnNext);
        this.#manualBtnNext = manualBtnNext;


        const subtitleTimeInfo = document.createElement("span");
        subtitleTimeInfo.style.cssText = `
            font-family: monospace;
            font-size: 13px;
            white-space: nowrap;
            margin: 0 10px;
            display: none
        `;
        this.subtitleTimeInfo = subtitleTimeInfo;
        this.startSubtitleTimeTracking();
        this.#manualControls.appendChild(this.subtitleTimeInfo);




        // кнопки управления записью

        const icon_mic = '<svg fill="#ffffff" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" xml:space="preserve" width="16px" height="16px" style="width: 16px; height: 16px; color: rgb(255, 255, 255);" stroke="#ffffff"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <g> <g> <path d="M488.413,118.27c0-31.606-12.309-61.323-34.659-83.671C411.664-7.493,345.498-11.175,299.184,23.53l-7.131-7.131 L268.211,40.24l7.12,7.12c-16.405,21.844-24.698,48.595-23.458,76.141L39.935,351.283l38.815,38.815 c-18.243,21.376-21.458,35.552-24.34,48.289c-2.975,13.143-5.545,24.493-30.822,49.771L47.429,512 c32.17-32.171,36.257-50.232,39.865-66.169c2.247-9.924,4.128-18.212,15.358-31.83l34.416,34.416l227.782-211.94 c1.797,0.081,3.593,0.133,5.382,0.133c25.634,0,50.338-8.262,70.754-23.594l7.124,7.124l23.841-23.841l-7.121-7.121 C480.132,168.825,488.413,144.186,488.413,118.27z M137.911,401.577L86.773,350.44l182.909-196.581l64.81,64.811L137.911,401.577 z M366.302,202.793l-80.745-80.745c-0.818-18.069,4.097-35.659,13.96-50.502l117.286,117.287 C401.963,198.697,384.374,203.609,366.302,202.793z M440.649,164.995L323.369,47.714c32.839-21.755,77.634-18.184,106.543,10.725 c15.982,15.982,24.783,37.231,24.783,59.83C454.695,135.143,449.785,151.259,440.649,164.995z"/> <rect x="191.378" y="260.003" transform="matrix(-0.7071 -0.7071 0.7071 -0.7071 165.2732 622.1811)" width="40.234" height="33.717"/> </g> </g> </g> </g></svg>';
        const icon_safe = '<svg width="16px" height="16px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 16px; height: 16px; color: rgb(250, 250, 250);" stroke="#fafafa"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><path fill-rule="evenodd" clip-rule="evenodd" d="M4 5C4 4.44772 4.44772 4 5 4H7V7C7 7.55228 7.44772 8 8 8H15C15.5523 8 16 7.55228 16 7V4H16.1716C16.4368 4 16.6911 4.10536 16.8787 4.29289L19.7071 7.12132C19.8946 7.30886 20 7.56321 20 7.82843V19C20 19.5523 19.5523 20 19 20H18V13C18 12.4477 17.5523 12 17 12H7C6.44772 12 6 12.4477 6 13V20H5C4.44772 20 4 19.5523 4 19V5ZM8 20H16V14H8V20ZM14 4H9V6H14V4ZM5 2C3.34315 2 2 3.34315 2 5V19C2 20.6569 3.34315 22 5 22H19C20.6569 22 22 20.6569 22 19V7.82843C22 7.03278 21.6839 6.26972 21.1213 5.70711L18.2929 2.87868C17.7303 2.31607 16.9672 2 16.1716 2H5Z" fill="#000000"/> </g></svg>';

        const manualBtnRecordMic = document.createElement('button');
        manualBtnRecordMic.innerHTML = `${icon_mic}`;
        manualBtnRecordMic.id = 'listen-manual-record-mic';
        manualBtnRecordMic.className = 'control-manual-btn';
        manualBtnRecordMic.style.display = 'none';
        manualBtnRecordMic.style.flexShrink = '0';
        manualBtnRecordMic.addEventListener('click', (e) => {
           this.micOn(e.currentTarget);
        });
        this.#manualControls.appendChild(manualBtnRecordMic);
        this.#manualBtnRecordMic = manualBtnRecordMic;


        const manualBtnRecordSave = document.createElement('button');
        manualBtnRecordSave.innerHTML = `${icon_safe}`;
        manualBtnRecordSave.title = 'Save audio file';
        manualBtnRecordSave.id = 'listen-manual-record-save';
        manualBtnRecordSave.className = 'control-manual-btn';
        manualBtnRecordSave.style.flexShrink = '0';
        manualBtnRecordSave.style.display = 'none';
        manualBtnRecordSave.addEventListener('click', () => {
            this.saveRecording();
        });
        this.#manualControls.appendChild(manualBtnRecordSave);
        this.#manualBtnRecordSave = manualBtnRecordSave;


        const downloadBtn = document.createElement('button');
        downloadBtn.textContent = '⬇︎ (0)';
        downloadBtn.title = 'Download all audio files';
        downloadBtn.className = 'control-manual-btn';
        downloadBtn.disabled = true;
        downloadBtn.style.display = 'none';
        downloadBtn.style.flexShrink = '0';
        downloadBtn.addEventListener('click', () => {
            this.downloadRecordings();
        });
        this.#manualControls.appendChild(downloadBtn);
        this.#downloadBtn = downloadBtn;



        // <audio id="recorded-audio" controls style="display:none; width:100%;"></audio>
        const manualRecordedAudio = document.createElement('audio');
        manualRecordedAudio.id = 'recorded-audio';
        manualRecordedAudio.controls = true;
        manualRecordedAudio.style.cssText = `
            display: none;
            flex: 1;
            min-width: 0;
            height: 36px;
        `;
        this.#manualControls.appendChild(manualRecordedAudio);
        this.#manualRecordedAudio = manualRecordedAudio;
        this.#record = new Record(this.#manualRecordedAudio);

        const manualInputRecord = document.createElement('textarea');
        manualInputRecord.id = 'listen-manual-input-record';
        manualInputRecord.lang = "en";
        manualInputRecord.spellcheck = "true";
        manualInputRecord.rows = "2";
        manualInputRecord.style.width = '100%';
        manualInputRecord.style.boxSizing = 'border-box';
        manualInputRecord.style.display = 'none';
        container.appendChild(manualInputRecord);
        this.#manualInputRecord = manualInputRecord;

        //===========================================

        const styleTag = document.createElement('style');
        styleTag.id = "listen-user-styles";
        container.appendChild(styleTag);
        
        listen_css_editor.addEventListener("input", () => {
            clearTimeout(this.#timer_css_editor);
            this.#timer_css_editor = setTimeout(() => {
                styleTag.textContent = listen_css_editor.value; // Применяем CSS
            }, 200);
        });

        styleTag.textContent = listen_css_editor.value;   
        container.appendChild(listen_subs);

    }

    saveRecording() {
        const blob = this.#record?.blob;

        if (!blob) return;

        const index = this.index === -1 ? 0 : this.index;

        this.#savedRecordings.set(index, blob);

        if (this.#downloadBtn) {
            this.#downloadBtn.disabled = false;
            this.#downloadBtn.textContent =
                `⬇︎ (${this.#savedRecordings.size}/${this.subs.length})`;
        }
        const icon_safe = '<svg width="16px" height="16px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 16px; height: 16px; color: rgb(255, 255, 255);" stroke="#fafafa"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><path fill-rule="evenodd" clip-rule="evenodd" d="M4 5C4 4.44772 4.44772 4 5 4H7V7C7 7.55228 7.44772 8 8 8H15C15.5523 8 16 7.55228 16 7V4H16.1716C16.4368 4 16.6911 4.10536 16.8787 4.29289L19.7071 7.12132C19.8946 7.30886 20 7.56321 20 7.82843V19C20 19.5523 19.5523 20 19 20H18V13C18 12.4477 17.5523 12 17 12H7C6.44772 12 6 12.4477 6 13V20H5C4.44772 20 4 19.5523 4 19V5ZM8 20H16V14H8V20ZM14 4H9V6H14V4ZM5 2C3.34315 2 2 3.34315 2 5V19C2 20.6569 3.34315 22 5 22H19C20.6569 22 22 20.6569 22 19V7.82843C22 7.03278 21.6839 6.26972 21.1213 5.70711L18.2929 2.87868C17.7303 2.31607 16.9672 2 16.1716 2H5Z" fill="#000000"/> </g></svg>';
        const icon_safe_ok = '<svg width="16px" height="16px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 16px; height: 16px; color: rgb(70, 236, 150);" stroke="#46ec96"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><path fill-rule="evenodd" clip-rule="evenodd" d="M4 5C4 4.44772 4.44772 4 5 4H7V7C7 7.55228 7.44772 8 8 8H15C15.5523 8 16 7.55228 16 7V4H16.1716C16.4368 4 16.6911 4.10536 16.8787 4.29289L19.7071 7.12132C19.8946 7.30886 20 7.56321 20 7.82843V19C20 19.5523 19.5523 20 19 20H18V13C18 12.4477 17.5523 12 17 12H7C6.44772 12 6 12.4477 6 13V20H5C4.44772 20 4 19.5523 4 19V5ZM8 20H16V14H8V20ZM14 4H9V6H14V4ZM5 2C3.34315 2 2 3.34315 2 5V19C2 20.6569 3.34315 22 5 22H19C20.6569 22 22 20.6569 22 19V7.82843C22 7.03278 21.6839 6.26972 21.1213 5.70711L18.2929 2.87868C17.7303 2.31607 16.9672 2 16.1716 2H5Z" fill="#000000"/> </g></svg>';
        
        this.#manualBtnRecordSave.innerHTML =  `${icon_safe_ok}`;

        setTimeout(() => {
            this.#manualBtnRecordSave.innerHTML = `${icon_safe}`;
        }, 1000);
    }

    renderComplexity(container_complexity) {
        const SKIP = new Set(['show_a1']);//  'show_other'
 
        const h4 = document.createElement('h4');
        h4.innerText = "Advanced vocabulary in this text";
        container_complexity.appendChild(h4);

        const ul = document.createElement('ul');

        for (const [key, words] of Object.entries(this.wordsLevel)) {
            if (SKIP.has(key)) continue;
            const match = key.match(/^show_([a-c]\d)$/);
            if (!match || words.length === 0) continue;

            const label = match[1].toUpperCase();

            const cleaned = words
                .map(w => w.replace(/[^a-zA-Z\-]/g, ''))
                .filter(w => w.length > 0);

            const seen = new Map();
            for (const w of cleaned) {
                if (!seen.has(w.toLowerCase())) seen.set(w.toLowerCase(), w);
            }
            const deduped = [...seen.values()]
                .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

            const li = document.createElement('li');
            li.innerHTML = `<b>${label}</b>: ${deduped.join(', ')}`;
            ul.appendChild(li);
        }

        container_complexity.appendChild(ul);
    }

    formatSubtitleTime(seconds) {
        const ms = Math.round(seconds * 1000);
        const hours = Math.floor(ms / 3600000);
        const minutes = Math.floor((ms % 3600000) / 60000);
        const secs = Math.floor((ms % 60000) / 1000);
        const millis = ms % 1000;

        const time = `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;

        return hours > 0
            ? `${String(hours).padStart(2, "0")}:${time}`
            : time;
    }

    updateSubtitleTimeInfo() {
        if (!this.subtitleTimeInfo ||
            this.subtitleTimeInfo.style.display === "none") {
            return;
        }

        const sub = this.subs[this.index];
        if (!sub) return;

        const start = this.formatSubtitleTime(sub.start);
        const current = this.formatSubtitleTime(this.#audio.currentTime);
        const end = this.formatSubtitleTime(sub.end);

        this.subtitleTimeInfo.textContent =
            `Start: ${start} | Current: ${current} | End: ${end}`;
    }

    startSubtitleTimeTracking() {
        if (this.subtitleTimeTrackingId) return;

        const tick = () => {
            this.updateSubtitleTimeInfo();

            this.subtitleTimeTrackingId = requestAnimationFrame(tick);
        };

        this.subtitleTimeTrackingId = requestAnimationFrame(tick);
    }

    async downloadRecordings() {
        if (!this.#savedRecordings.size) return;

        const button = this.#downloadBtn;
        button.disabled = true;
        button.textContent = 'Preparing...';

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        let context = null;

        try {
            context = new AudioContextClass({
                sampleRate: 24000
            });

            // Sort recordings by subtitle index.
            const recordings = [...this.#savedRecordings.entries()]
                .sort((a, b) => a[0] - b[0]);

            const audioParts = [];
            let totalLength = 0;

            for (const [index, blob] of recordings) {
                const arrayBuffer = await blob.arrayBuffer();
                const decoded = await context.decodeAudioData(arrayBuffer);

                const samples = new Float32Array(decoded.length);

                // Convert audio to mono.
                for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
                    const data = decoded.getChannelData(channel);

                    for (let i = 0; i < data.length; i++) {
                        samples[i] += data[i] / decoded.numberOfChannels;
                    }
                }

                audioParts.push(samples);
                totalLength += samples.length;
            }

            // Merge all audio fragments.
            const merged = new Float32Array(totalLength);

            let offset = 0;

            for (const part of audioParts) {
                merged.set(part, offset);
                offset += part.length;
            }

            // Create a single WAV file.
            //const wav = this.createWav(merged, context.sampleRate);
            //const url = URL.createObjectURL(wav);
            //const ex_file = 'wav';

            const mp3 = this.createMp3(merged, context.sampleRate);
            const url = URL.createObjectURL(mp3);
            const ex_file = 'mp3';

            const link = document.createElement('a');
  
            link.href = url;

            const title = (document.querySelector('main h1')?.textContent.trim()
                || 'my-audiobook')
                .replace('Listen:','')
                .replace(/[<>:"/\\|?*]/g, '')
                .trim()
                .replace(/\s+/g, '_');

            const now = new Date();
            const pad = n => String(n).padStart(2, '0');

            const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
            const time = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

            link.download = `${title || 'my-audiobook'}_${date}_${time}.${ex_file}`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);

        } catch (error) {
            console.error('Listen: audio export failed:', error);
        } finally {
            if (context) await context.close().catch(() => {});

            button.disabled = false;
            button.textContent =
                `⬇︎ (${this.#savedRecordings.size}/${this.subs.length})`;
        }
    }

    createMp3(samples, sampleRate, bitrate = 64) {
        const encoder = new lamejs.Mp3Encoder(1, sampleRate, bitrate);
        const chunks = [];
        const pcm = new Int16Array(samples.length);

        for (let i = 0; i < samples.length; i++) {
            const s = Math.max(-1, Math.min(1, samples[i]));
            pcm[i] = s < 0 ? s * 32768 : s * 32767;
        }

        for (let i = 0; i < pcm.length; i += 1152) {
            const chunk = encoder.encodeBuffer(pcm.subarray(i, i + 1152));
            if (chunk.length) chunks.push(chunk);
        }

        const tail = encoder.flush();
        if (tail.length) chunks.push(tail);

        return new Blob(chunks, { type: 'audio/mpeg' });
    }

    createWav(samples, sampleRate) {
        const buffer = new ArrayBuffer(44 + samples.length * 2);
        const view = new DataView(buffer);

        const writeString = (offset, value) => {
            for (let i = 0; i < value.length; i++) {
                view.setUint8(offset + i, value.charCodeAt(i));
            }
        };

        // WAV header.
        writeString(0, 'RIFF');
        view.setUint32(4, buffer.byteLength - 8, true);
        writeString(8, 'WAVE');

        // Format chunk.
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true); // PCM
        view.setUint16(22, 1, true); // Mono
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);

        // Data chunk.
        writeString(36, 'data');
        view.setUint32(40, samples.length * 2, true);

        // Float32 to signed 16-bit PCM.
        for (let i = 0; i < samples.length; i++) {
            const sample = Math.max(-1, Math.min(1, samples[i]));

            view.setInt16(
                44 + i * 2,
                sample < 0 ? sample * 0x8000 : sample * 0x7fff,
                true
            );
        }

        return new Blob([buffer], {
            type: 'audio/wav'
        });
    }
}






