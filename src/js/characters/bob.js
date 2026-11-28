'use strict';

class Bob {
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
        this.avatar.setImage('../img/daily_practice/senior.jpeg');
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
            'height': 'short',
            'bodyType': 'chubby',
            'skin': 'light',
            'eyes': 'gray',
            'eyeSize': 'big',
            'hair': 'brown',
            'hairstyle': 'short',
            'clothing': 'sweater',
            'clothes': 'red',
            'pattern': 'none',
            'sleeves': 'short',
            'outerwear': 'none',
            'coatColor': 'green',
            'bottom': 'jeans',
            'bottomLength': 'long',
            'bottomColor': 'blue',
            'socks': 'yes',
            'sockColor': 'white',
            'shoes': 'flats',
            'shoeColor': 'black',
            'glasses': 'none',
            'hat': 'none',
            'hatColor': 'red',
            'scarf': 'none',
            'scarfColor': 'red',
            'watch': 'none',
            'belt': 'yes',
            'bag': 'none',
            'bagColor': 'brown',
            'necklace': 'none',
            'ring': 'none',
            'earrings': 'none',
            'facialHair': 'none',
            'freckles': 'none',
            'tattoo': 'none'
        });
 
        // [tag, sentence, spoken, info value, audio path]
        // Michael C. Vincent


        const all_sentences = {
            name: [ ["name", "Hello there! My name is Bob.","Bob"] ],
            age: [ ["age", "I am fifty-five years old.","fifty-five"]],
            look: [ ["look", "I'm an adult. I'm short and chubby. " +
                 "I have light skin and big gray eyes. " +
                 "I have short brown hair. " +
                 "I'm wearing a red sweater with short sleeves. " +
                 "I'm wearing blue jeans, white socks and black flats.", ""] ],
            from: [
                ["from", "I'm originally from Scotland.", "Scotland"],
                ["from1", "I come from Canada.", "Canada"],
                ["from2", "I'm originally from Australia.", "Australia"]
            ],
            live: [
                ["live", "My home is in Manchester.", "Manchester"],
                ["live1", "My home is in Toronto.", "Toronto"],
                ["live2", "I'm living in Sydney.", "Sydney"]
            ],
            liveWith: [
                ["liveWith", "I live with my wife.", "my wife"],
                ["liveWith1", "I live alone.", "alone"],
                ["liveWith2", "I live with my wife and our dog.", "my wife and our dog"]
            ],
            job: [
                ["job", "I work as a bus driver.", "bus driver"],
                ["job1", "My occupation is mechanic.", "mechanic"],
                ["job2", "I work as a taxi driver.", "taxi driver"]
            ],
            workStudy: [
                ["workStudy", "I work for a bus company.", "a bus company"],
                ["workStudy1", "I work at a car repair shop.", "a car repair shop"],
                ["workStudy2", "I work from home.", "work from home"]
            ],
            likes: [
                ["likes", "I enjoy fishing and gardening.", "fishing and gardening"],
                ["likes1", "I love watching football on TV.", "watching football on TV"],
                ["likes2", "My hobby is cooking for my family.", "cooking for my family"]
            ],
            routine: [
                ["routine", "I usually get up at five in the morning.", "get up at five in the morning"],
                ["routine1", "Every evening, I read a newspaper.", "read a newspaper in the evening"],
                ["routine2", "I often walk my dog after breakfast.", "walk my dog after breakfast"]
            ],
            family: [
                ["family", "I have two children.", "two children"],
                ["family1", "I've got one son and one daughter.", "one son and one daughter"],
                ["family2", "I have three grandchildren.", "three grandchildren"]
            ],
            languages: [
                ["languages", "I speak English and a little French.", "English and a little French"],
                ["languages1", "My native language is English.", "English"],
                ["languages2", "I'm learning French.", "learning French"]
            ]
            
        };

 
        this.messages = [];

        for (const [key, variants] of Object.entries(all_sentences)) {
            const randomIndex = Math.floor(Math.random() * variants.length);
            const [id, sentence, value] = variants[randomIndex];

            this.messages.push([key, sentence, false, value, id]);
        }
 
        /*this.messages = [
            ['name', 'Hello there! My name is Bob.', false, 'Bob', 'path to audio'],
            ['age', "I am fifty-five years old.", false, 'fifty-five', 'path to audio'],
            ['look',
                 "I'm an adult. I'm short and chubby. " +
                 "I have light skin and big gray eyes. " +
                 "I have short brown hair. " +
                 "I'm wearing a red sweater with short sleeves. " +
                 "I'm wearing blue jeans, white socks and black flats.",
                false, '', 'path to audio'
            ],
            ['from', "I'm originally from Scotland.", false, 'Scotland', 'path to audio'],
            ['live', "My home is in Manchester.", false, 'Manchester', 'path to audio'],
            ['liveWith', "I live with my wife.", false, 'wife', 'path to audio'],
            ['job', "I work as a bus driver.", false, 'bus driver', 'path to audio'],
            ['workStudy', "I work for a bus company.", false, 'bus company', 'path to audio'],
            ['likes', "I enjoy fishing and gardening.", false, 'fishing and gardening', 'path to audio'],
            ['routine', "I usually get up at five in the morning.", false, 'get up at five', 'path to audio'],
            ['family', "I have two children.", false, 'two children', 'path to audio'],
            ['languages', "I speak English and a little French.", false, 'English and a little French', 'path to audio']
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
            this.phrase = new Audio(`${this.path_url}/sources/about_myself/bob/${previous[4]}.opus`);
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
        this.phrase = new Audio(`${this.path_url}/sources/about_myself/bob/${message[4]}.opus`);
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

        // Проверяем, обращаются ли к Bob
        if (!new RegExp(`\\b${this.info.name.toLowerCase()}\\b`).test(normalized)) {
            return false;
        }

        // Убираем имя персонажа
        const question = normalized
            .replace(/\bbob\b/g, '')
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