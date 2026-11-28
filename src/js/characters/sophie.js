'use strict';

class Sophie {
    #editor_voice = null;
    avatar = null;
    info = {};
    messages = [];
    history = [];
    messageIndex = 0;
    historyIndex = 0;
    historyElement = null;
    practice_speaking = null;
    phrase = null;

    constructor(root, practice_speaking) {
        this.path_url = window.location.hostname.includes('github.io') ? '/grammar_of_english': '';
        this.practice_speaking = practice_speaking;
        this.#editor_voice = new EditorVoice({callback: {}});
        this.avatar = new Avatar({root});
        this.avatar.setMode('computer');
        this.avatar.setImage('../img/daily_practice/woman.jpeg');
        this.info = {
            name: '',          // What's your name?
            age: '',           // How old are you?
            from: '',          // Where are you from?
            live: '',          // Where do you live?
            liveWith: '',      // Who do you live with?
            job: '',           // What do you do?
            workStudy: '',     // Where do you work or study?
            likes: '',         // What do you like doing?
            routine: '',       // What do you usually do?
            family: '',        // Have you got any brothers or sisters?
            languages: ''      // What languages do you speak?
        };

        this.avatar.setAppearance({ 
            'age': 'adult',
            'height': 'average',
            'bodyType': 'slim',
            'skin': 'light',
            'eyes': 'green',
            'eyeSize': 'small',
            'hair': 'brown',
            'hairstyle': 'long',
            'clothing': 'tanktop',
            'clothes': 'brown',
            'pattern': 'none',
            'sleeves': 'short',
            'outerwear': 'short',
            'coatColor': 'green',
            'bottom': 'skirt',
            'bottomLength': 'short',
            'bottomColor': 'black',
            'socks': 'none',
            'sockColor': 'white',
            'shoes': 'boots',
            'shoeColor': 'black',
            'glasses': 'round',
            'hat': 'none',
            'hatColor': 'red',
            'scarf': 'none',
            'scarfColor': 'red',
            'watch': 'none',
            'belt': 'none',
            'bag': 'none',
            'bagColor': 'brown',
            'necklace': 'none',
            'ring': 'none',
            'earrings': 'none',
            'facialHair': 'none',
            'freckles': 'none',
            'tattoo': 'none'
        });

        // Adela
        const all_sentences = {
            name: [ ["name", "Nice to meet you! I'm Sophie.","Sophie"] ],
            age: [ ["age", "I'm thirty-seven years old.","thirty-seven"]],
            look: [ ["look",  "I'm an adult. I'm of average height and slim. " +
                "I have light skin and small green eyes. " +
                "I have long brown hair and I wear round glasses. "  +
                "I'm wearing a brown tank top and a short green coat. "  +
                "I'm wearing a short black skirt and black boots.", ""] ],
            from: [
                ["from", "I'm from Italy.", "Italy"],
                ["from1", "I come from France.", "France"],
                ["from2", "I'm originally from Portugal.", "Portugal"]
            ],
            live: [
                ["live", "I'm living in Barcelona.", "Barcelona"],
                ["live1", "I live in Madrid.", "Madrid"],
                ["live2", "My home is in Valencia.", "Valencia"]
            ],
            liveWith: [
                ["liveWith", "I live alone.", "alone"],
                ["liveWith1", "I live with my boyfriend.", "my boyfriend"],
                ["liveWith2", "I live with my best friend.", "my best friend"]
            ],
            job: [
                ["job", "I work as an English teacher.", "English teacher"],
                ["job1", "My occupation is designer.", "designer"],
                ["job2", "I work as a nurse.", "nurse"]
            ],
            workStudy: [
                ["workStudy", "I work at a language school.", "a language school"],
                ["workStudy1", "I work for an international company.", "an international company"],
                ["workStudy2", "I study Spanish at university.", "Spanish at university"]
            ],
            likes: [
                ["likes", "My hobbies are travelling and cooking.", "travelling and cooking"],
                ["likes1", "I enjoy reading books in my free time.", "reading books in my free time"],
                ["likes2", "I love dancing and listening to music.", "dancing and listening to music"]
            ],
            routine: [
                ["routine", "After work, I usually go to the gym.", "go to the gym after work"],
                ["routine1", "Every morning, I drink coffee and read the news.", "drink coffee and read the news"],
                ["routine2", "I often meet my friends on weekends.", "meet my friends on weekends"]
            ],
            family: [
                ["family", "I have two brothers.", "two brothers"],
                ["family1", "I've got one older sister.", "one older sister"],
                ["family2", "I'm an only child.", "only child"]
            ],
            languages: [
                ["languages", "I speak Italian, English and Spanish.", "Italian, English and Spanish"],
                ["languages1", "My first language is Italian.", "Italian"],
                ["languages2", "I can speak French and English.", "French and English"]
            ]
                    
        };
 
        this.messages = [];
        for (const [key, variants] of Object.entries(all_sentences)) {
            const randomIndex = Math.floor(Math.random() * variants.length);
            const [id, sentence, value] = variants[randomIndex];

            this.messages.push([key, sentence, false, value, id]);
        }

       /* this.messages = [
            ['name', "Nice to meet you! I'm sophie.", false, 'sophie', 'path to audio'],
            ['age', 'I\'m thirty-seven years old.', false, 'thirty-seven', 'path to audio'],
            ['look',
                "I'm an adult. I'm of average height and slim. " +
                "I have light skin and small green eyes. " +
                "I have long brown hair and I wear round glasses. "  +
                "I'm wearing a brown tank top and a short green coat. "  +
                "I'm wearing a short black skirt and black boots.",
                false, '', 'path to audio'
            ],
            ['from', "I'm from Italy.", false, 'Italy', 'path to audio'],
            ['live', "I'm living in Barcelona.", false, 'Barcelona', 'path to audio'],
            ['liveWith', "I live alone.", false, 'alone', 'path to audio'],
            ['job', "I work as an English teacher.", false, 'English teacher', 'path to audio'],
            ['workStudy', "I work at a language school.", false, 'language school', 'path to audio'],
            ['likes', "My hobbies are travelling and cooking.", false, 'travelling and cooking', 'path to audio'],
            ['routine', "After work, I usually go to the gym.", false, 'go to the gym after work', 'path to audio'],
            ['family', "I have two brothers.", false, 'two brothers', 'path to audio'],
            ['languages', "I speak Italian, English and Spanish.", false, 'Italian, English and Spanish', 'path to audio']
        ];*/


        this.questions = {
            name: [
                "what's your name",
                "what is your name"
            ],
            age: [
                "how old are you",
                "what is your age"
            ],
            from: [
                "where are you from"
            ],
            live: [
                "where do you live"
            ],
            liveWith: [
                "who do you live with"
            ],
            job: [
                "what do you do",
                "what is your job"
            ],
            workStudy: [
                "where do you study",
                "where do you work"
            ],
            likes: [
                "what do you like doing",
                "what do you like to do"
            ],
            routine: [
                "what do you usually do"
            ],
            family: [
                "have you got any brothers or sisters",
                "do you have any brothers or sisters"
            ],
            languages: [
                "what languages do you speak"
            ]
        };


        // Очередь вопросов, которые Tom может задать пользователю.
        this.question_queue = [
            ['name', "What's your name?"],
            ['age', "How old are you?"],
            ['from', "Where are you from?"],
            ['live', "Where do you live?"],
            ['liveWith', "Who do you live with?"],
            ['job', "What do you do?"],
            ['workStudy', "Where do you study or work?"],
            ['likes', "What do you like doing?"],
            ['routine', "What do you usually do?"],
            ['family', "Have you got any brothers or sisters?"],
            ['languages', "What languages do you speak?"]
        ];
    }

    getCurrentMessage() {
        return this.history[this.historyIndex] ?? null;
    }

    prevMessage() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
        }
    }

    nextMessage() {
        if (this.historyIndex < this.history.length) {
            this.historyIndex++;
        }
    }

    speak() {
        // Находимся на уже произнесённой реплике — просто повторяем её.
        const previous = this.getCurrentMessage();
        if (previous) {
            if (this.phrase) {
                this.phrase.pause();
                this.phrase.src = '';
            }
            this.phrase = new Audio(`${this.path_url}/sources/about_myself/sophie/${previous[4]}.opus`);
            this.phrase.play();
            return null;
        }

        // Находимся после истории — берём следующую реплику сценария.
        while (
            this.messageIndex < this.messages.length &&
            this.messages[this.messageIndex][2]
        ) {
            this.messageIndex++;
        }

        if (this.messageIndex >= this.messages.length) {
            return null;
        }

        const message = this.messages[this.messageIndex];
        this.messageIndex++;
        return this.sayMessage(message);
    }

    sayMessage(message) {
        if (this.phrase) {
            this.phrase.pause();
            this.phrase.src = '';
        }
        this.phrase = new Audio(`${this.path_url}/sources/about_myself/sophie/${message[4]}.opus`);
        this.phrase.play();

        // Даже повторный ответ на вопрос записываем как новую реплику истории.
        this.history.push(message);
        this.historyIndex = this.history.length - 1;

        // Новые реплики отображаются один раз; повтор через Prev/Play не добавляется.
        this.practice_speaking.addDialogue(this, message[1]);

        if (!message[2]) {
            message[2] = true;
            const tag = message[0];
            if (Object.hasOwn(this.info, tag)) {
                this.info[tag] = message[3];
                this.practice_speaking.updateInfoCard(this);
            }
        }

        return message[1];
    }

    // Очередь ответов о себе;
    answer(tag) {
        const message = this.messages.find(item => item[0] === tag);
        if (!message) return null;
        return this.sayMessage(message);
    }

    askQuestion(userInfo) {
        // Ищем вопросы по незаполненным полям
        const available = this.question_queue.filter(([tag]) =>
            userInfo[tag] === '' ||
            userInfo[tag] === null ||
            userInfo[tag] === undefined
        );

        // Если всё заполнено, используем полный список
        const questions = available.length
            ? available
            : this.question_queue;

        if (!questions.length) return;

        // Выбираем случайный вопрос
        const index = Math.floor(Math.random() * questions.length);
        const [tag, text] = questions[index];

        // Озвучиваем и записываем в историю
        this.sayMessage([
            `${tag}`,
            text,
            false,
            '',
            `question_${tag}`
        ]);
    }

    handleUserMessage(text) {
        if (this.info.name.length == 0){
            return false;
        }
        const normalized = text.toLowerCase()
            .replace(/[’‘]/g, "'")
            .replace(/[?!.,]/g, '')
            .replace(/\s+/g, ' ')
            .trim();

        // Проверяем, обращаются ли к sophie
        if (!new RegExp(`\\b${this.info.name.toLowerCase()}\\b`).test(normalized)) {
            return false;
        }

        // Убираем имя персонажа
        const question = normalized
            .replace(/\bsophie\b/g, '')
            .trim();

        // Определяем тему вопроса
        for (const [tag, variants] of Object.entries(this.questions)) {
            if (variants.some(variant => question.includes(variant))) {
                this.answer(tag);
                return true;
            }
        }

        return false;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Tom;
}