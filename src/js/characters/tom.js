'use strict';

class Tom {
    #editor_voice = null;
    avatar = null;
    info = {};
    messages = [];
    history = [];
    messageIndex = 0;
    historyIndex = 0;
    historyElement = null;
    phrase = null;
    practice_speaking = null;

    constructor(root, practice_speaking) {

        /*this.sound_name = new Audio('/sources/about_myself/tom/name.opus');
        this.sound_name.currentTime = 0;
        this.sound_name.play();*/


        this.practice_speaking = practice_speaking;
        this.#editor_voice = new EditorVoice({callback: {}});
        this.avatar = new Avatar({root});
        this.avatar.setMode('computer');
        this.avatar.setImage('../img/daily_practice/child.jpeg');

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
            'age': 'child',
            'height': 'short',
            'bodyType': 'average',
            'skin': 'light',
            'eyes': 'blue',
            'eyeSize': 'small',
            'hair': 'blonde',
            'hairstyle': 'side_part',
            'clothing': 'tshirt',
            'clothes': 'yellow',
            'pattern': 'none',
            'sleeves': 'long',
            'outerwear': 'none',
            'coatColor': 'beige',
            'bottom': 'jeans',
            'bottomLength': 'long',
            'bottomColor': 'blue',
            'socks': 'none',
            'sockColor': 'white',
            'shoes': 'sneakers',
            'shoeColor': 'red',
            'glasses': 'none',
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

        // voice Liam
        const all_sentences = {
            name: [ ["name", "Hey! I am Tom.","Tom"] ],
            age: [ ["age", "I'm six years old.","six"]],
            look: [ ["look", 'I\'m a child. ' +
                'I\'m short and I have an average build. ' +
                'I have light skin and small blue eyes. ' +
                'I have blonde hair and a side part. ' +
                'I\'m wearing a yellow T-shirt with long sleeves. ' +
                'I\'m wearing blue jeans, white socks and red sneakers.', ""] ],
            from: [
                ["from", "I come from England.", "England"],
                ["from1", "I'm from Scotland.", "Scotland"],
                ["from2", "I'm originally from Ireland.", "Ireland"]
            ],
            live: [
                ["live", "I live in London.", "London"],
                ["live1", "My home is in Bristol.", "Bristol"],
                ["live2", "I'm living in Manchester.", "Manchester"]
            ],
            liveWith: [
                ["liveWith", "I live with my mum and dad.", "mum and dad"],
                ["liveWith1", "I live with my grandparents.", "my grandparents"],
                ["liveWith2", "I live with my parents and my sister.", "my parents and my sister"]
            ],
            job: [
                ["job", "I'm a schoolboy.", "schoolboy"],
                ["job1", "My occupation is student.", "student"],
                ["job2", "I work as a child actor.", "child actor"]
            ],
            workStudy: [
                ["workStudy", "I go to primary school.", "primary school"],
                ["workStudy1", "I study English at school.", "English at school"],
                ["workStudy2", "I study maths and English.", "maths and English"]
            ],
            likes: [
                ["likes", "I love playing football and drawing pictures.", "playing football and drawing pictures"],
                ["likes1", "I like playing with my toys.", "playing with my toys"],
                ["likes2", "My favourite hobby is riding my bike.", "riding my bike"]
            ],
            routine: [
                ["routine", "Every morning, I walk to school with my dad.", "walk to school with my dad"],
                ["routine1", "I usually play football after school.", "play football after school"],
                ["routine2", "After dinner, I watch cartoons.", "watch cartoons after dinner"]
            ],
            family: [
                ["family", "I have one little sister.", "one little sister"],
                ["family1", "I've got two brothers.", "two brothers"],
                ["family2", "I'm an only child.", "only child"]
            ],
            languages: [
                ["languages", "I speak English.", "English"],
                ["languages1", "I can speak English and French.", "English and French"],
                ["languages2", "I'm learning Spanish.", "learning Spanish"]
            ]
            
        };
           
        
        this.messages = [];

        for (const [key, variants] of Object.entries(all_sentences)) {
            const randomIndex = Math.floor(Math.random() * variants.length);
            const [id, sentence, value] = variants[randomIndex];

            this.messages.push([key, sentence, false, value, id]);
        }
    

        // [tag, sentence, spoken, info value, audio path]
        // voice Liam
       /* this.messages = [
            ['name', "Hey! I am Tom.", false, 'Tom', 'name'],
            ['age', "I'm six years old.", false, 'six', 'age'],
            ['look',
                'I\'m a child. ' +
                'I\'m short and I have an average build. ' +
                'I have light skin and small blue eyes. ' +
                'I have blonde hair and a side part. ' +
                'I\'m wearing a yellow T-shirt with long sleeves. ' +
                'I\'m wearing blue jeans, white socks and red sneakers.',
                false, '', 'look'
            ],
            ['from', "I come from England.", false, 'England', 'from'],
            ['live', "I live in London.", false, 'London', 'live'],
            ['liveWith', "I live with my mum and dad.", false, 'my mum and dad', 'liveWith'],
            ['job', "I'm a schoolboy.", false, 'schoolboy', 'job'],
            ['workStudy', "I go to primary school.", false, 'primary school', 'workStudy'],
            ['likes', "I love playing football and drawing pictures.", false, 'football and drawing', 'likes'],
            ['routine', "Every morning, I walk to school with my dad.", false, 'walk to school with my dad', 'routine'],
            ['family', "I have one little sister.", false, 'one little sister', 'family'],
            ['languages', "I speak English.", false, 'English', 'languages']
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
            this.phrase = new Audio(`/sources/about_myself/tom/${previous[4]}.opus`);
            this.phrase.play();

            //this.#editor_voice.speak(previous[1]);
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
        this.phrase = new Audio(`/sources/about_myself/tom/${message[4]}.opus`);
        this.phrase.play();

        //this.#editor_voice.speak(message[1]);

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

        // Проверяем, обращаются ли к Tom
        if (!new RegExp(`\\b${this.info.name.toLowerCase()}\\b`).test(normalized)) {
            return false;
        }

        // Убираем имя персонажа
        const question = normalized
            .replace(/\btom\b/g, '')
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