'use strict';

if (!('webkitSpeechRecognition' in window)) {
    upgrade();
}

class EditorVoice { 
    #voice; 
    #recognizerResult = '';
    #callbackId = null;
    static activeMicEl = null;  
    #callbackRecognition = null;
    static currentCallback = null;

    static recognizer = null;
    static synth = null;
    //static utterThis = null;
    static speechStart = false;
    static storeAudio = null;
    static isActivePractice3 = false;
    static #skillEvidence = null;

    speak(val, skillEvidence = null){
        const synth = window.speechSynthesis;
        EditorVoice.#skillEvidence?.cancel();
        EditorVoice.#skillEvidence = skillEvidence ?? null;
        synth.cancel();  // Останавливаем предыдущее воспроизведение
        // Создаём отдельный объект для каждого предложения
        const utterance = new SpeechSynthesisUtterance(val);
        utterance.rate = 0.8;// скорость
        utterance.pitch = 1.0;// 0-2.0 высота голоса
        utterance.lang = 'en-US';
        if (this.#voice) {
            utterance.voice = this.#voice;
        }
        utterance.onstart = () => {
            skillEvidence?.start();
            console.log('Speech started:', val);
        };
        utterance.onend = () => {
            skillEvidence?.end();
            if (EditorVoice.#skillEvidence === skillEvidence) EditorVoice.#skillEvidence = null;
            console.log('Speech finished:', val);
        };
        utterance.onerror = (event) => {
            skillEvidence?.cancel();
            if (EditorVoice.#skillEvidence === skillEvidence) EditorVoice.#skillEvidence = null;
            console.error('Speech error:', event.error, event);
        };
        synth.speak(utterance);            
    }

    micOn(micEl, id=null){
        this.#callbackId = id;
        EditorVoice.activeMicEl = micEl;
        EditorVoice.currentCallback = this.#callbackRecognition; // Сохраняем колбэк этого объекта
        
        if (EditorVoice.speechStart == false){
            EditorVoice.recognizer.start();
            EditorVoice.activeMicEl.style.backgroundColor = '#e95400';
        } else {
            EditorVoice.recognizer.stop();
        }
    }
     
    stopMic(micEl) {
        if (EditorVoice.activeMicEl !== micEl) return;

        if (EditorVoice.speechStart) {
            EditorVoice.recognizer.stop();
        }

        micEl.style.backgroundColor = '';
    }
    
    #setVoice(lang = "en-US") {
        const voices = EditorVoice.synth.getVoices();
        this.#voice =
            voices.find(voice => voice.lang === lang) ??
            voices.find(voice => voice.lang.startsWith('en-')) ??
            null;
        if(this.#voice != null){console.log('Selected voice:', this.#voice);}
    }

    constructor({rate=0.8, pitch=1.0, lang='en-US', callback}) {

        EditorVoice.synth = window.speechSynthesis;
        //EditorVoice.storeAudio = storeAudio;
        this.#voice = null;
        this.#callbackRecognition = callback;

        //this.#play_success = document.getElementById("play_success");
        //this.#play_success.load();
        //this.#play_success.volume = 0.3;

        // in Google Chrome the voices are not ready on page load
        this.#setVoice(lang);
        EditorVoice.synth.addEventListener('voiceschanged', () => {
            this.#setVoice(lang);
        });

        /*EditorVoice.utterThis = new SpeechSynthesisUtterance();
        EditorVoice.utterThis.rate = rate;// скорость
        EditorVoice.utterThis.pitch = pitch;// 0-2.0 высота голоса
        EditorVoice.utterThis.voice = this.#voice;
        EditorVoice.utterThis.lang = lang;
        //this.utterThis.onend = function(event) { console.log('Finished in ' + event.elapsedTime + ' seconds.'); }
        EditorVoice.utterThis.onstart = function (event) {
            console.log('onstart SpeechSynthesisUtterance'); 
        };

        EditorVoice.utterThis.onend = function (event) {
            console.log('onend SpeechSynthesisUtterance');
        };*/

        //EditorVoice.utterThis.onerror = function (event) {console.log('onerror SpeechSynthesisUtterance ',event);};
        //EditorVoice.utterThis.onpause = function (event) {console.log('onpause SpeechSynthesisUtterance');};
        //EditorVoice.utterThis.onresume = function (event) {console.log('onresume SpeechSynthesisUtterance');};
        //EditorVoice.utterThis.onmark = function (event) {console.log('onmark SpeechSynthesisUtterance');};
        //EditorVoice.utterThis.onboundary = function (event) {console.log('onboundary SpeechSynthesisUtterance');};

        //----------------------------------------------------
        // Создаем распознаватель
        EditorVoice.recognizer = new webkitSpeechRecognition();
        //
        //  var bg = document.querySelector('html');
        //  const colors = [ 'aqua' , 'azure' , 'beige', 'bisque', 'black', 'blue', 'brown', 'chocolate', 'coral', 'crimson', 'cyan', 'fuchsia', 'ghostwhite', 'gold', 'goldenrod', 'gray', 'green', 'indigo', 'ivory', 'khaki', 'lavender', 'lime', 'linen', 'magenta', 'maroon', 'moccasin', 'navy', 'olive', 'orange', 'orchid', 'peru', 'pink', 'plum', 'purple', 'red', 'salmon', 'sienna', 'silver', 'snow', 'tan', 'teal', 'thistle', 'tomato', 'turquoise', 'violet', 'white', 'yellow'];
        //  const grammar = `#JSGF V1.0; grammar colors; public <color> = ${colors.join(' | ')};`
        //  const speechRecognitionList = new webkitSpeechGrammarList();
        //  speechRecognitionList.addFromString(grammar, 1);
        //  recognizer.grammars = speechRecognitionList;
        //
        EditorVoice.recognizer.lang = 'en-US';// Какой язык будем распознавать? en-US,ru-Ru
        EditorVoice.recognizer.continuous = false;// true - непрерывный захват результатов/false - только одного результата при каждом запуске распознавания
        EditorVoice.recognizer.interimResults = false;// true - распознавание началось ещё до того, как пользователь закончит говорить
        EditorVoice.recognizer.maxAlternatives = 2;// максимальное количество SpeechRecognitionAlternatives на результат

        EditorVoice.recognizer.onresult = function (event) {
            this.#recognizerResult='';
            // Запускается, когда распознаватель речи возвращает результат
            var result = event.results[event.resultIndex];
            if (result.isFinal) {
                //console.log(`Точность: ${result[0].confidence.toFixed(4)}: ${result[0].transcript}`);
                //result_speak = result[0].transcript;
                // TODO: перенес показ конечного результата в событие завершения прослушивания
                //textarea.value = result[0].transcript; 
                //if (colors.indexOf(result[0].transcript,0) != -1){ bg.style.backgroundColor = result[0].transcript;}
                this.#recognizerResult = result[0].transcript;
            } else {
                //console.log(`Точность ${result[0].confidence.toFixed(4)}: ${result[0].transcript}`);
                // TODO: даже если ответ не будет распознан до состояния isFinal то возможно промежуточный результат что-то даст
                if (result[0].confidence > 0.6){
                    //result_speak = result[0].transcript;
                    //console.log('Результат: ', result[0].transcript);
                    this.#recognizerResult = result[0].transcript;
                }
            }

            //console.log(`распознано: ${this.#recognizerResult}`)
            if (this.#recognizerResult != ''){
                if (EditorVoice.currentCallback) {
                    EditorVoice.currentCallback(digitsToWords(this.#recognizerResult), this.#callbackId);
                }
                // управление должно быть в методе инициировавшим распознание
                // if (EditorVoice.speechStart == false){EditorVoice.recognizer.start();}
                this.#recognizerResult='';
                // EditorVoice.recognizer.stop();
                // EditorVoice.speechStart = false;
                // if (EditorVoice.activeMicEl) EditorVoice.activeMicEl.style.backgroundColor = '';              
            }
        }.bind(this);

        EditorVoice.recognizer.onstart = function (event) {
            console.info('onstart');
            EditorVoice.speechStart = true;
        }.bind(this);

        EditorVoice.recognizer.onerror = function (event) {
            // event SpeechRecognitionErrorEvent
            if (event.error == 'no-speech'){
                EditorVoice.recognizer.stop();
                EditorVoice.speechStart = false;
            }else{
                console.error('onerror ',event.error);
            }
        }.bind(this);

        EditorVoice.recognizer.onend = function (event) {
            //console.info('onend');
        };
        EditorVoice.recognizer.onaudiostart = function (event) {
            // Запускается, когда пользовательский агент начал захват звука.
            console.info('onaudiostart начал захват звука');
        };
        EditorVoice.recognizer.onsoundstart = function (event) {
            // Запускается при обнаружении какого-либо звука, возможно, речи.Активно после onstart и onaudiostart
            console.info('onsoundstart какого-либо звук');
        };
        EditorVoice.recognizer.onspeechstart = function (event) {
            // Активна речь
            console.info('onspeechstart активна речь');
        };
        EditorVoice.recognizer.onspeechend = function (event) {
            // Речь не распознается
            console.info('onspeechend речь не распознается');
        };
        EditorVoice.recognizer.onsoundend = function (event) {
            // Запускается, когда какой-либо звук больше не определяется
            console.info('onsoundend какой-либо звук больше не определяется');
        };
        EditorVoice.recognizer.onaudioend = function (event) {
            // Запускается, когда пользовательский агент закончил захват звука. 
            console.info('onaudioend закончил захват звука');
            if (this.#recognizerResult != ''){
                //console.log('----->',`${this.#recognizerResult}`);
                if (EditorVoice.currentCallback) {
                    EditorVoice.currentCallback(digitsToWords(this.#recognizerResult), this.#callbackId);
                }
                this.#recognizerResult='';
            }
            EditorVoice.recognizer.stop();
            EditorVoice.speechStart = false;
            if (EditorVoice.activeMicEl) {  
                EditorVoice.activeMicEl.style.backgroundColor = '';
            }
        }.bind(this);
        
        EditorVoice.recognizer.onnomatch = function (event) {
            // Запускается, когда распознаватель речи возвращает окончательный результат без гипотезы распознавания
            // event SpeechRecognitionEvent
            console.info('onnomatch');
            EditorVoice.recognizer.stop();
            EditorVoice.speechStart = false;
        };
    }
}

// Показывает подсказку
function showClue(id) {
    var el = document.getElementById(id);
    el.style.visibility = "visible"; 

    setTimeout(function() {
        el.style.visibility = "hidden";
    }, 5000);
}

// Перемешивать слова в педложении
function shuffleSentence(sentence) {
    const cleanedSentence = sentence
        .replace(/[.,]/g, "")        // Убираем точки и запятые
        .replace(/([!?])/g, " $1 ")  // Отделяем ? и ! пробелами
        .toLowerCase();              // Приводим к нижнему регистру

    const words = cleanedSentence.split(" ");
    for (let i = words.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));   
        [words[i], words[j]] = [words[j], words[i]];    
    }
    return words.join(" ");
}

// Выдать рандомный вариант
function getRandomMix(arr, is_third_length=true) {
    let random_size_arr = 0; 
    
    if (is_third_length){
        random_size_arr = Math.ceil(arr.length / 3); 
    }else{
        random_size_arr = arr.length
    }

    if (arr.length <= 20){random_size_arr = arr.length};
    
    const randomIndices = new Set(); 
    while (randomIndices.size < random_size_arr) {
        const randomIndex = Math.floor(Math.random() * arr.length);
        randomIndices.add(randomIndex);
    }
    const randomElements = Array.from(randomIndices).map(index => arr[index]);
    return randomElements;
}

// Преобразование числа (целого) в английские слова
function numberToEnglishWords(num) {
    if (num === 0) return 'zero';

    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven',
                  'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
                  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty',
                  'seventy', 'eighty', 'ninety'];
    const scales = ['', 'thousand', 'million', 'billion', 'trillion'];

    function belowThousand(n) {
        let str = '';
        if (n >= 100) {
            str += ones[Math.floor(n / 100)] + ' hundred';
            n %= 100;
            if (n > 0) str += ' ';
        }
        if (n >= 20) {
            str += tens[Math.floor(n / 10)];
            n %= 10;
            if (n > 0) str += '-' + ones[n];
        } else if (n > 0) {
            str += ones[n];
        }
        return str;
    }

    // Разбиваем число на группы по 3 цифры
    const groups = [];
    let n = Math.abs(num);
    while (n > 0) {
        groups.push(n % 1000);
        n = Math.floor(n / 1000);
    }

    const parts = [];
    for (let i = groups.length - 1; i >= 0; i--) {
        if (groups[i] === 0) continue;
        let part = belowThousand(groups[i]);
        if (scales[i]) part += ' ' + scales[i];
        parts.push(part);
    }

    let result = parts.join(' ');
    if (num < 0) result = 'minus ' + result;
    return result;
}

function digitsToWords(text) {
    return text.replace(/-?\d+/g, (match) => {
        const num = parseInt(match, 10);
        return numberToEnglishWords(num);
    });
}