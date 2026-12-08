'use strict';

class PracticeSpeaking {
    #editor_voice = null;
    recognition_timer = null;
    avatar = null;
    info = null;
    history = null;
    input = null;
    avatarExpressions = null;
    person2 = null;
    person3 = null;
    sound_appearance_save = null;
    aboutMyselfNLP = null;

    constructor() {
      
        this.path_url = window.location.hostname.includes('github.io') ? '/grammar_of_english': '';

        this.#editor_voice = new EditorVoice({callback: (result, id) => this.recognition(result, id)});
        this.aboutMyselfNLP = new AboutMyselfNLP();
        this.avatarExpressions = new AvatarExpressions();

        const roots = document.querySelectorAll('.avatar-builder');
        this.avatar = new Avatar({root: roots[0]});
        this.avatar.setMode('user');
        this.avatar.reset();
        this.info = {
            name: '',          // What's your name?           My name is Anna.
            age: '',           // How old are you?            I'm 26 years old.
            from: '',          // Where are you from?         I'm from Spain.
            live: '',          // Where do you live?          I live in London. 
            liveWith: '',      // Who do you live with?       I live with my family.
            job: '',           // What do you do?             I'm a student. / I'm a teacher.
            workStudy: '',     // Where do you work or study? I study at university.
            likes: '',         // What do you like doing?     I like reading books.
            routine: '',       // What do you usually do?     I usually go for a walk after school.
            family: '',        // Have you got any brothers or sisters?  I have one brother.
            languages: ''      // What languages do you speak?           I speak English and Spanish.
        };

        this.history = null;
        this.input = null;

        this.createInfoCard(this);
        this.updateInfoCard(this);
        this.createDialogueUI(this);
        //this.addDialogue(this, 'Hello!');

        
        const characters = [Tom, Bob, Sophie];
        for (let i = characters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [characters[i], characters[j]] = [characters[j], characters[i]];
        }
        this.person2 = new characters[0](roots[1], this);
        this.person3 = new characters[1](roots[2], this);
        
      

        this.createInfoCard(this.person2);
        this.updateInfoCard(this.person2);
        this.createDialogueUI(this.person2);
        //this.addDialogue(this.person2, 'Hello!');

        if (this.person3){
            this.createInfoCard(this.person3);
            this.updateInfoCard(this.person3);
            this.createDialogueUI(this.person3);
            //this.addDialogue(this.person3, 'Hello!');
        }
 
        this.createAppearanceCheckbox(this);

        this.sound_appearance_save = new Audio(this.path_url + '/sources/appearance_save.opus');
        this.sound_appearance_save.preload = 'auto';
    }
  
    recognition(recognition, id=null){
         if (this.recognition_timer) {
            clearTimeout(this.recognition_timer);
        }
        this.recognition_timer = setTimeout(() => {
            this.setRecognition(recognition, 1);
            this.recognition_timer = null;  
        }, 500); 
    }

    setRecognition(recognition, question_number){
        if (this.input) {
            this.input.value = recognition;
        }
        this.checkAppearanceActivation(recognition);
        this.transcription(recognition);
    }

    createDialogueUI(person) {
        const container = person.avatar.root.closest('.avatar-character');
        const isUser = person.avatar.mode === 'user';

        const wrapper = document.createElement('div');
        wrapper.className = 'practice-dialogue';

        const history = document.createElement('textarea');
        history.className = 'dialogue-history';
        history.placeholder = 'Character dialogue...';
        history.readOnly = true;

        wrapper.append(history);

        person.historyElement = history;
        person.input = null;

        if (isUser) {
            const input = document.createElement('textarea');
            input.className = 'dialogue-input';
            input.placeholder = 'your answer...';
            const icon_mic = '<svg fill="#000000" height="16px" width="16px" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" xml:space="preserve" style="width: 16px; height: 16px; color: rgb(0, 0, 0);"><g id="SVGRepo_bgCarrier" stroke-width="0"/><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"/><g id="SVGRepo_iconCarrier"><g> <g> <path d="M275.333,47.36c-9.892,13.171-16.809,28.133-20.491,43.971L397.031,233.52c15.834-3.686,30.791-10.614,43.958-20.503 L275.333,47.36z"/> </g> </g> <g> <g> <path d="M245.828,130.001L39.935,351.282l38.815,38.815c-18.243,21.376-21.458,35.552-24.34,48.289 c-2.975,13.143-5.545,24.493-30.822,49.771L47.429,512c32.17-32.17,36.258-50.232,39.866-66.168 c2.247-9.924,4.127-18.212,15.358-31.83l34.416,34.416l221.283-205.893L245.828,130.001z M213.806,302.997l-28.451-28.451 l23.841-23.841l28.451,28.451L213.806,302.997z"/> </g> </g> <g> <g> <path d="M453.753,34.598c-42.089-42.09-108.255-45.773-154.569-11.069l165.649,165.649c15.299-20.354,23.58-44.993,23.578-70.908 C488.412,86.663,476.103,56.947,453.753,34.598z"/></g> </g> </g></svg>';
        
            const say = document.createElement('button');
            say.type = 'button';
            say.innerHTML = `${icon_mic} say`;
            say.addEventListener('click', (e) => {
                this.onSay(e.target, person);
            });
            const actions = document.createElement('div');
            actions.className = 'dialogue-actions';
            

            const save = document.createElement('button');
            save.type = 'button';
            save.textContent = 'save';
            save.addEventListener('click', () => {
                const text = input.value.trim();
                if (!text) return;

                this.addDialogue(person, text);
                this.parseUserInfo(text);
                this.handleUserMessage(text);
                input.value = '';
            });

            actions.append(say, save);
            wrapper.append(input, actions);
            person.input = input;

        } else {
            const controls = document.createElement('div');
            controls.className = 'dialogue-actions';

            const prev = document.createElement('button');
            prev.type = 'button';
            prev.textContent = 'prev.';
            prev.addEventListener('click', () => person.prevMessage());

            const play = document.createElement('button');
            play.type = 'button';
            play.textContent = 'play';
            play.addEventListener('click', () => {

                const sentence = person.speak();
                /*if (sentence){
                    this.addDialogue(person, sentence);
                } */
            });

            const next = document.createElement('button');
            next.type = 'button';
            next.textContent = 'next';
            next.addEventListener('click', () => person.nextMessage());

            const question = document.createElement('button');
            question.type = 'button';
            question.textContent = 'question';
            question.addEventListener('click', () => {
                person.askQuestion(this.info);
            });

            controls.append(prev, play, next, question);
            wrapper.append(controls);
        }
        container.append(wrapper);
    }
 
    handleUserMessage(text) {
        if (this.person2) {
            this.person2.handleUserMessage(text);
        }

        if (this.person3) {
            this.person3.handleUserMessage(text);
        }
    }

    addDialogue(person, text) {
        const element = person.historyElement;
        if (!element) return;

        element.value += (element.value ? '\n' : '') + text;
        element.scrollTop = element.scrollHeight;
    }
 
    onSay(micEl, person) {
        console.log('Microphone clicked:', person);
        this.#editor_voice.micOn(micEl);
    }

    createInfoCard(person) {
        const container = person.avatar.root.querySelector('.avatar-preview');

        const card = document.createElement('div');
        card.className = 'avatar-info';

        for (const key of Object.keys(person.info)) {
            const row = document.createElement('div');
            row.className = 'avatar-info-row';

            const label = document.createElement('span');
            label.textContent = `${key.charAt(0).toUpperCase() + key.slice(1)}:`;

            const value = document.createElement('span');
            value.dataset.info = key;
            value.textContent = '—';

            row.append(label, value);
            card.append(row);
        }
        container.append(card);
    }


    updateInfoCard(person) {
        for (const [key, value] of Object.entries(person.info)) {
            const field = person.avatar.root.querySelector(
                `.avatar-info [data-info="${key}"]`
            );
            if (field) field.textContent = value === '' || value == null ? '—' : value;
        }
    }

    appearanceActivationPhrases = [
        'change my appearance',
        'let me describe my appearance',
        'about my appearance',
        'i want to describe myself',
        'let me tell you about myself'
    ];

    createAppearanceCheckbox(person) {
        const label = document.createElement('label');

        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip-content';

        const item = document.createElement('span');
        item.textContent = "Voice activation:";
        tooltip.appendChild(item);

        this.appearanceActivationPhrases.forEach(phrase => {
            const item = document.createElement('span');
            item.textContent = '● ' + phrase.charAt(0).toUpperCase() + phrase.slice(1);
            tooltip.appendChild(item);
        });
        label.classList.add('tooltip');
        label.appendChild(tooltip);  

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        label.append(checkbox, ' change appearance');

        // Вручную можно только выключать
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                checkbox.checked = false;
            }
        });
        person.avatar.root.querySelector('.avatar-editor').prepend(label);
        person.appearanceCheckbox = checkbox;
    }
 
    checkAppearanceActivation(text) {
        const normalized = text.toLowerCase()
            .replace(/[^\p{L}\p{N}\s]/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        const speech = ` ${normalized} `;
        if (this.appearanceActivationPhrases.some(phrase =>
            speech.includes(` ${phrase} `)
        )) {
            this.appearanceCheckbox.checked = true;
            this.sound_appearance_save.currentTime = 0;
            this.sound_appearance_save.play();
        }
    }
 
    transcription(recognition){
        if (this.appearanceCheckbox.checked) {
            // Изменение внешности разрешено
            const changes = this.avatarExpressions.find(recognition);
            if (Object.keys(changes).length > 0) {
                this.sound_appearance_save.currentTime = 0;
                this.sound_appearance_save.play();
            }
            console.log('transcription',changes);
            this.avatar.setAppearance(changes);

            /*this.avatar.setAppearanceInfo({
                age: 'adult',
                height: 'tall'
            });*/
        }
    }


    parseUserInfo(text) {
        const changes = this.aboutMyselfNLP.find(text);

        Object.assign(this.info, changes);

        if (Object.keys(changes).length > 0) {
            this.updateInfoCard(this);
        }

        return changes;
        /*        
        const changes = {};

        const normalized = String(text)
            .replace(/[’‘]/g, "'")
            .replace(/\beveryday\b/gi, 'every day')
            // Не разделяем: Every morning, I... / After breakfast, I...
            .replace(
                /\b((?:every|after)\s+[^,.!?;]+),\s*(i\b)/gi,
                '$1 $2'
            )
            // Разделяем: I'm from Spain, but I live in London.
            .replace(/,\s*(?:but|and)\s+(?=i\b)/gi, '. ')
            .replace(/\s+/g, ' ')
            .trim();

        // Разделяем самостоятельные утверждения.
        const clauses = normalized.split(
            /[.!?;]+|,\s*(?=(?:i|my|you|people|every|after)\b)|\s+(?:and|but)\s+(?=(?:i|my)\b)/i
        ).map(s => s.trim()).filter(Boolean);

        const rules = {
            name: [
                /^my name is ([\p{L}'-]+)$/iu,
                /^(?:you can call me|please call me|people call me) ([\p{L}'-]+)$/iu
            ],

            age: [
                /^i(?:'m| am) (\d{1,3}) years? old$/i,
                /^my age is (\d{1,3})$/i
            ],

            from: [
                /^i(?:'m| am) (?:originally )?from ([\p{L}' -]+)$/iu,
                /^i come from ([\p{L}' -]+)$/iu
            ],

            live: [
                /^i live in ([\p{L}' -]+)$/iu,
                /^i'm living in ([\p{L}' -]+)$/iu,
                /^my home is in ([\p{L}' -]+)$/iu
            ],

            liveWith: [
                /^i live with ([\p{L}' -]+)$/iu,
                /^i live alone$/i
            ],

            job: [
                /^i work as an? ([\p{L}' -]+)$/iu,
                /^my occupation is ([\p{L}' -]+)$/iu
            ],

            workStudy: [
                /^i study (.+)$/i,
                /^i go to school$/i,
                /^i work (?:at|in|for) (.+)$/i,
                /^i work from home$/i
            ],

            likes: [
                /^i (?:like|love|enjoy) (.+)$/i,
                /^my (?:favourite|favorite) hobby is (.+)$/i,
                /^my hobby is (.+)$/i
            ],

            routine: [
                // I usually read books.
                /^i (?:usually|often|sometimes|always) (.+)$/i,

                // Every morning I drink coffee.
                // After breakfast I go for a walk.
                /^(?:every|after) (.+?)\s+i\s+(.+)$/i,

                // I go for a walk every day.
                // I read books after dinner.
                /^i (.+?) (?:every|after) (.+)$/i
            ],

            family: [
                /^(?:i have|i have got|i've got) ((?:(?:[\p{L}\d'-]+\s+)?(?:brothers?|sisters?|children|kids))(?:\s+and\s+(?:(?:[\p{L}\d'-]+\s+)?(?:brothers?|sisters?|children|kids)))*)$/iu,
                /^i'm an only child$/i
            ],

            languages: [
                /^i (?:can speak|speak) (.+)$/i,
                /^my (?:native|first) language is (.+)$/i,
                /^i'm learning (.+)$/i
            ]
        };

        for (const clause of clauses) {

            // I live in London with my family.
            // Сразу заполняем два поля.
            const combined = clause.match(
                /^i live in ([\p{L}' -]+?) with ([\p{L}' -]+)$/iu
            );

            if (combined) {
                changes.live = combined[1].trim();
                changes.liveWith = combined[2].trim();
                continue;
            }

            for (const [key, patterns] of Object.entries(rules)) {
                const match = patterns
                    .map(pattern => clause.match(pattern))
                    .find(Boolean);

                if (!match) continue;

                let value = match[1]?.trim();

                if (key === 'age') {
                    value = Number(value);
                }

                if (key === 'liveWith' && !value) {
                    value = 'alone';
                }

                if (key === 'family' && !value) {
                    value = 'only child';
                }

                if (key === 'workStudy' && !value) {
                    value = clause.replace(/^i /i, '');
                }

                // Сохраняем всё предложение о привычке,
                // а не только отдельную часть.
                if (key === 'routine') {
                    value = clause;
                }

                if (
                    key === 'languages' &&
                    /^i'm learning /i.test(clause)
                ) {
                    value = `learning ${value}`;
                }

                changes[key] = value;
                break;
            }
        }

        Object.assign(this.info, changes);

        if (Object.keys(changes).length) {
            this.updateInfoCard(this);
        }

        return changes;
        */
    }


}