'use strict';

/**
 * Recognizes simple A1–A2 first-person descriptions and returns
 * { type: value } appearance changes. No DOM / SVG dependencies.
 * Pass Avatar.sections to avoid duplicating the appearance schema.
 */
class AvatarExpressions {
    constructor(sections = Avatar.sections) {
        this.allowed = new Map();
        this.rules = [];

        for (const [, fields] of sections) {
            for (const [type, , values] of fields) {
                this.allowed.set(type, new Set(values));
            }
        }

        this.buildRules();
    }

    normalize(text) {
        return String(text)
            .toLowerCase()
            .replace(/[’‘]/g, "'")
            .replace(/\b(i am)\b/g, "i'm")
            .replace(/\b(i have got|i've got)\b/g, 'i have')
            .replace(/\bgrey\b/g, 'gray')
            .replace(/[.,!?;:()]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /** Add your own pattern. Pattern must not use g / y flags. */
    add(type, value, pattern) {
        if (!this.allowed.has(type) || !this.allowed.get(type).has(value)) {
            throw new Error(`Unknown avatar property: ${type}=${value}`);
        }
        if (!(pattern instanceof RegExp)) pattern = new RegExp(pattern, 'i');
        this.rules.push({ type, value, pattern: new RegExp(pattern.source, 'i') });
    }

    /** Escaped word alternatives (for both user-defined and built-in vocabularies). */
    choices(values) {
        return values.map(v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .sort((a, b) => b.length - a.length).join('|');
    }

    addDescriptor(type, values, nouns) {
        const nounPattern = this.choices(nouns);
        for (const [value, spellings] of Object.entries(values)) {
            const valPattern = this.choices(spellings);
            // "I have blue eyes", "blue eyes", "a blue shirt".
            this.add(type, value, new RegExp(`\\b(?:${valPattern})\\s+(?:${nounPattern})\\b`, 'i'));
            // "My eyes are blue", "my hair is black", "my shirt is red".
            this.add(type, value, new RegExp(`\\b(?:${nounPattern})\\s+(?:is|are|looks?|color is|colour is)\\s+(?:${valPattern})\\b`, 'i'));
            // "the color of my hair is black".
            this.add(type, value, new RegExp(`\\b(?:${nounPattern})\\s+(?:color|colour)\\s+is\\s+(?:${valPattern})\\b`, 'i'));
        }
    }

    // One method per appearance category. Shared color dictionaries live here.
    buildRules() {
        const colors = {
            black:['black'], brown:['brown'], blonde:['blonde','blond'], red:['red','ginger'],
            gray:['gray'], white:['white'], blue:['blue'], green:['green'],
            yellow:['yellow'], orange:['orange'], purple:['purple'], pink:['pink'], beige:['beige']
        };
        const clothColors = Object.fromEntries(
            ['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']
                .map(v => [v, colors[v]])
        );
        const hairColors = Object.fromEntries(
            ['black','brown','blonde','red','gray','white','blue','green','yellow','orange','purple','pink','beige']
                .map(v => [v, colors[v]])
        );

        this.buildBasicAppearanceRules(hairColors);
        this.buildClothingRules(clothColors);
        this.buildAccessoryVocabulary(clothColors);
        this.buildFaceDetailVocabulary();
    }

    // BASIC APPEARANCE: a vocabulary and a small context parser, not phrase-by-phrase rules.
    // All four appearance categories use their own contextual vocabulary.
    buildBasicAppearanceRules(hairColors) {
        this.basicVocabulary = {
            age: {
                child: ['child', 'kid', 'little boy', 'little girl'],
                teenager: ['teenager', 'teen', 'teenage boy', 'teenage girl'],
                adult: ['adult', 'grown-up', 'grown up'],
                senior: ['senior', 'senior citizen', 'elderly', 'elderly person', 'older person', 'old man', 'old woman']
            },
            height: {
                short: ['short'], average: ['average height', 'medium height', 'of average height'],
                tall: ['tall']
            },
            bodyType: {
                slim: ['slim', 'thin', 'skinny'],
                average: ['average build', 'medium build'],
                chubby: ['chubby', 'overweight', 'plump'],
                strong: ['strong', 'muscular', 'athletic', 'well-built']
            },
            skin: { light: ['light', 'fair'], medium: ['medium', 'tan', 'tanned'], dark: ['dark'] },
            // Preserve the user's actual eyeColors, including dark -> brown and black.
            eyes: { blue: ['blue'], green: ['green'], brown: ['brown', 'dark'],
                    gray: ['gray'], black: ['black'] },
            eyeSize: { small: ['small', 'little'], medium: ['medium', 'average sized', 'average-sized'],
                       big: ['big', 'large'] },
            hair: hairColors,
            hairstyle: {
                short: ['short', 'short haircut'], side_part: ['side part', 'side parting'],
                spiky: ['spiky'], curly: ['curly', 'curls'], long: ['long', 'shoulder-length'],
                bob: ['bob', 'bob haircut', 'bob hairstyle'],
                ponytail: ['ponytail', 'pony tail'], afro: ['afro'],
                mohawk: ['mohawk'], bald: ['bald', 'no hair']
            }
        };
    }

    // Match whole words (including multi-word expressions); return the LAST mention.
    findWord(words, dictionary) {
        const matches = [];
        for (const [value, synonyms] of Object.entries(dictionary)) {
            for (const synonym of synonyms) {
                const parts = synonym.toLowerCase().split(' ');
                for (let i = 0; i <= words.length - parts.length; i++) {
                    if (parts.every((part, j) => words[i + j] === part)) {
                        matches.push({value, at: i});
                    }
                }
            }
        }
        return matches.sort((a, b) => a.at - b.at).at(-1)?.value;
    }

    // Adjectives near a named feature, e.g. "big dark eyes", "hair is long and brown".
    // Only vocabulary for THAT feature is considered: "dark skin" cannot change eyes.
    parseFeature(words, nouns, types, result) {
        for (let i = 0; i < words.length; i++) {
            if (!nouns.includes(words[i])) continue;
            const left = [];
            for (let j = i - 1; j >= 0 && left.length < 7; j--) {
                if (['and', 'very', 'really', 'quite', 'rather'].includes(words[j])) continue;
                const possible = types.some(type => this.findWord([words[j]], this.basicVocabulary[type]));
                if (!possible) break;
                left.unshift(words[j]);
            }
            const right = [];
            let k = i + 1;
            if (['color', 'colour', 'tone'].includes(words[k])) k++;
            if (['is', 'are', 'looks', 'look'].includes(words[k])) {
                k++;
                for (; k < words.length && right.length < 8; k++) {
                    if (['and', 'very', 'really', 'quite', 'rather', 'no'].includes(words[k])) {
                        if (words[k] === 'no') break;
                        continue;
                    }
                    // A new subject or noun ends this description.
                    if (['my', 'i', "i'm", 'eyes', 'eye', 'hair', 'skin', 'with', 'but', 'have', 'has', 'the'].includes(words[k])) break;
                    const possible = types.some(type => this.findWord([words[k]], this.basicVocabulary[type]));
                    if (!possible) break;
                    right.push(words[k]);
                }
            }
            // Ignore negative claims: "I don't have blue eyes", "my eyes aren't blue".
            const prefix = words.slice(Math.max(0, i - 9), i).join(' ');
            const negative = /(?:don't|do not|haven't|have no|not have)(?:\s+\w+){0,4}$/.test(prefix)
                || ["aren't", "isn't", 'not'].includes(words[i + 1])
                || words[i + 1] === 'are' && words[i + 2] === 'not'
                || words[i + 1] === 'is' && words[i + 2] === 'not';
            if (negative) continue;
            const descriptors = [...left, ...right];
            for (const type of types) {
                let value = this.findWord(descriptors, this.basicVocabulary[type]);
                if (type === 'hairstyle') {
                    // "long curly brown hair": curly is the drawable hairstyle; length isn't a separate field.
                    for (const special of ['ponytail', 'bob', 'afro', 'mohawk', 'curly', 'spiky', 'side_part']) {
                        if (this.findWord(descriptors, {[special]: this.basicVocabulary.hairstyle[special]})) {
                            value = special;
                            break;
                        }
                    }
                }
                if (value && this.allowed.get(type)?.has(value)) result[type] = value;
            }
        }
    }

    parseBasicAppearance(text) {
        const words = text.replace(/-/g, '-').split(/\s+/).filter(Boolean);
        const out = {};
        const v = this.basicVocabulary;

        // Features with an explicit noun: their adjectives cannot leak into one another.
        this.parseFeature(words, ['eyes', 'eye'], ['eyes', 'eyeSize'], out);
        this.parseFeature(words, ['skin', 'complexion'], ['skin'], out);
        this.parseFeature(words, ['hair'], ['hair', 'hairstyle'], out);

        // Hair styles that aren't ordinary adjectives: "I have a bob", "I wear a ponytail".
        const hairPhrases = [
            /\b(?:i have|i wear|i'm wearing|my hair is|i wear my hair in|i usually wear my hair in)\s+(?:(?:a|an)\s+)?(ponytail|pony tail|mohawk|afro|bob|side part|side parting)\b/g,
            /\b(?:i'm bald|i have no hair|i have curls)\b/g
        ];
        for (const pattern of hairPhrases) {
            for (const match of text.matchAll(pattern)) {
                const phrase = match[1] || (match[0].includes('curls') ? 'curls' : 'bald');
                const value = this.findWord(phrase.split(' '), v.hairstyle);
                if (value && this.allowed.get('hairstyle')?.has(value)) out.hairstyle = value;
            }
        }

        // "I'm a tall, slim adult", "I'm short but muscular".
        // Only examine self-description, not clothes or somebody else's appearance.
        for (const match of text.matchAll(/\bi'm\s+([^.!?]*?)(?=\bwith\b|\bi have\b|\bi wear\b|$)/g)) {
            let phrase = match[1].trim();
            if (/^(?:not|no|wearing|going|putting|looking|holding|carrying|sitting|standing)\b/.test(phrase)) continue;
            phrase = phrase.replace(/\b(?:a|an|the|very|quite|really|rather|and|but|young)\b/g, ' ');
            const terms = phrase.split(/\s+/).filter(Boolean);
            for (const type of ['age', 'height', 'bodyType']) {
                const value = this.findWord(terms, v[type]);
                if (value && this.allowed.get(type)?.has(value)) out[type] = value;
            }
            if (/\bin my teens\b/.test(match[1]) && this.allowed.get('age')?.has('teenager')) out.age = 'teenager';
        }
        // Noun-based alternatives: "I have a slim build", "My height is average".
        const build = text.match(/\b(?:i have (?:a|an)|my build is)\s+((?:\w+[ -]?){1,3})\s*build\b/);
        if (build) {
            const value = this.findWord(build[1].trim().split(/\s+/), v.bodyType);
            if (value && this.allowed.get('bodyType')?.has(value)) out.bodyType = value;
        }
        const height = text.match(/\b(?:my height is|i'm of)\s+((?:average|medium|short|tall)(?:\s+height)?)\b/);
        if (height) {
            const value = this.findWord(height[1].split(' '), v.height);
            if (value && this.allowed.get('height')?.has(value)) out.height = value;
        }
        return out;
    }

    // CLOTHING: detect a garment first, then read the descriptors attached to it.
    // Accessory color rules remain untouched and belong to the original parser.
    buildClothingRules(clothColors) {
        this.clothingVocabulary = {
            clothing: {
                tanktop: ['tank top', 'vest top'],
                tshirt: ['t-shirt', 't shirt', 'tee shirt', 'tee'],
                sweater: ['sweater', 'jumper', 'pullover'],
                hoodie: ['hoodie'], shirt: ['shirt', 'button-up shirt'],
                jacket: ['jacket'], dress: ['dress']
            },
            outerwear: { coat: ['coat', 'overcoat'] },
            bottom: {
                jeans: ['jeans'], trousers: ['trousers', 'pants'],
                shorts: ['shorts'], skirt: ['skirt']
            },
            socks: { yes: ['socks'] },
            shoes: {
                sneakers: ['sneakers', 'trainers'],
                boots: ['boots'], flats: ['flats', 'flat shoes']
            },
            colors: clothColors,
            pattern: {
                plain: ['plain', 'solid color', 'solid colour'],
                striped: ['striped', 'stripes'],
                checked: ['checked', 'checkered', 'checked pattern'],
                spotted: ['spotted', 'spots', 'polka-dot', 'polka dot']
            },
            sleeves: {
                short: ['short-sleeved', 'short sleeved', 'short sleeves'],
                long: ['long-sleeved', 'long sleeved', 'long sleeves']
            },
            length: { short: ['short'], long: ['long'] }
        };

    }

    // Word/phrase matching over tokens, sorted longest-first to prevent "shirt"
    // from matching inside "t-shirt" or shorter aliases shadowing longer ones.
    clothingMatches(words, dictionary) {
        const result = [];
        for (const [value, aliases] of Object.entries(dictionary)) {
            for (const alias of aliases) {
                const parts = alias.split(/\s+/);
                for (let i = 0; i <= words.length - parts.length; i++) {
                    if (parts.every((part, offset) => words[i + offset] === part)) {
                        result.push({value, start:i, end:i + parts.length});
                    }
                }
            }
        }
        return result.sort((a,b) => a.start-b.start || (b.end-b.start)-(a.end-a.start));
    }

    // Only keep the nearest descriptor of a given kind, inside this garment's phrase.
    clothingDescriptor(words, dictionary) {
        return this.clothingMatches(words, dictionary).at(-1)?.value;
    }

    parseClothing(text) {
        const words = text.split(/\s+/).filter(Boolean);
        const v = this.clothingVocabulary;
        const out = {};
        const categories = ['clothing', 'outerwear', 'bottom', 'socks', 'shoes'];
        const garments = categories.flatMap(category =>
            this.clothingMatches(words, v[category])
                .map(match => ({...match, category}))
        ).sort((a,b) => a.start-b.start || (b.end-b.start)-(a.end-a.start));

        // Keep the longest matching garment at each position.
        const items = [];
        for (const garment of garments) {
            if (items.some(item => garment.start >= item.start && garment.start < item.end)) continue;
            items.push(garment);
        }

        for (let index = 0; index < items.length; index++) {
            const item = items[index];
            const prev = items[index-1];
            const next = items[index+1];
            const begin = prev ? prev.end : 0;
            const end = next ? next.start : words.length;

            // Before a garment: "red striped T-shirt", "long black coat".
            // Stop at a conjunction separating unrelated phrases.
            let left = words.slice(Math.max(begin, item.start-8), item.start);
            const lastAnd = left.lastIndexOf('and');
            if (lastAnd !== -1) left = left.slice(lastAnd+1);

            // After a garment: "my sweater is blue", "shirt has long sleeves".
            // Only consume an explicit predicate, not adjectives belonging to
            // the next garment (e.g. "shirt and blue jeans").
            let right = [];
            const following = words.slice(item.end, end);
            if (['is','are','has','have','with'].includes(following[0])) {
                right = following.slice(1, 7);
                const endAt = right.findIndex(w => ['and','but','with','i','my',"i'm"].includes(w));
                if (endAt !== -1) right = right.slice(0,endAt);
            }
            const descriptors = [...left, ...right];
            const color = this.clothingDescriptor(descriptors, v.colors);
            const set = (key,value) => {
                if (value && this.allowed.get(key)?.has(value)) out[key] = value;
            };

            if (item.category === 'clothing') {
                set('clothing', item.value);
                set('clothes', color);
                set('pattern', this.clothingDescriptor(descriptors, v.pattern));
                set('sleeves', this.clothingDescriptor(descriptors, v.sleeves));
            } else if (item.category === 'outerwear') {
                set('coatColor', color);
                set('outerwear', this.clothingDescriptor(descriptors, v.length));
            } else if (item.category === 'bottom') {
                set('bottom', item.value);
                set('bottomColor', color);
                if (item.value === 'skirt') {
                    set('bottomLength', this.clothingDescriptor(descriptors, v.length));
                }
            } else if (item.category === 'socks') {
                set('socks', 'yes');
                set('sockColor', color);
            } else if (item.category === 'shoes') {
                set('shoes', item.value);
                set('shoeColor', color);
            }
        }

        // "My shoes are white": color is known, shoe model is not.
        if (!items.some(item => item.category === 'shoes')) {
            const match = text.match(/\b(?:my|the) shoes (?:are|is) (\w+)\b/);
            if (match) {
                const color = this.clothingDescriptor([match[1]], v.colors);
                if (color && this.allowed.get('shoeColor')?.has(color)) out.shoeColor = color;
            }
        }
        return out;
    }

    // ACCESSORIES: first identify the object, then read only its own descriptors.
    buildAccessoryVocabulary(colors) {
        this.accessoryVocabulary = {
            glasses: { round: ['round glasses'], square: ['square glasses'],
                       sunglasses: ['sunglasses', 'sun glasses'] },
            hat: { cap: ['cap', 'baseball cap'], beanie: ['beanie'],
                   winter: ['winter hat', 'woolly hat'] },
            scarf: { yes: ['scarf'] },
            watch: { yes: ['watch'] },
            belt: { yes: ['belt'] },
            bag: { yes: ['bag', 'handbag', 'hand bag'] },
            necklace: { beads: ['necklace', 'beaded necklace', 'bead necklace', 'beads'] },
            ring: { yes: ['ring', 'rings'] },
            earrings: { studs: ['earrings', 'stud earrings', 'studs', 'small earrings'],
                        single_hoop: ['hoop earring', 'single hoop', 'hoop earrings'] },
            colors
        };
    }

    parseAccessories(text) {
        const words = text.split(/\s+/).filter(Boolean);
        const v = this.accessoryVocabulary;
        const out = {};
        const categories = ['glasses', 'hat', 'scarf', 'watch', 'belt', 'bag',
                            'necklace', 'ring', 'earrings'];
        const matches = categories.flatMap(category =>
            this.clothingMatches(words, v[category]).map(m => ({...m, category}))
        );
        // Generic nouns let us read a color without guessing a subtype.
        for (const noun of ['hat', 'glasses', 'eyeglasses']) {
            matches.push(...this.clothingMatches(words, {generic: [noun]}).map(m => ({
                ...m, category: noun === 'hat' ? 'hat' : 'glasses', value: null
            })));
        }
        matches.sort((a,b) => a.start-b.start || (b.end-b.start)-(a.end-a.start));
        const items = [];
        for (const item of matches) {
            if (items.some(existing => item.start >= existing.start && item.start < existing.end)) continue;
            items.push(item);
        }
        for (let index = 0; index < items.length; index++) {
            const item = items[index];
            const prev = items[index - 1];
            const next = items[index + 1];
            const begin = prev ? prev.end : 0;
            const end = next ? next.start : words.length;
            let left = words.slice(Math.max(begin, item.start - 7), item.start);
            const andIndex = left.lastIndexOf('and');
            if (andIndex !== -1) left = left.slice(andIndex + 1);
            let right = [];
            const following = words.slice(item.end, end);
            if (['is','are','has','have','with'].includes(following[0])) {
                right = following.slice(1, 7);
                const stop = right.findIndex(w => ['and','but','with','my','i',"i'm"].includes(w));
                if (stop !== -1) right = right.slice(0,stop);
            }
            const descriptors = [...left, ...right];
            const color = this.clothingDescriptor(descriptors, v.colors);
            const set = (key, value) => {
                if (value && this.allowed.get(key)?.has(value)) out[key] = value;
            };
            if (item.category === 'glasses') {
                set('glasses', item.value);
            } else if (item.category === 'hat') {
                set('hat', item.value);
                set('hatColor', color);
            } else if (item.category === 'scarf') {
                set('scarf', 'yes');
                set('scarfColor', color);
            } else if (item.category === 'bag') {
                set('bag', 'yes');
                set('bagColor', color);
            } else {
                set(item.category, item.value);
            }
        }
        return out;
    }

    // FACE DETAILS: small, explicit vocabulary for drawable features.
    buildFaceDetailVocabulary() {
        this.faceVocabulary = {
            facialHair: {
                beard: ['beard', 'full beard'],
                mustache: ['mustache', 'moustache'],
                goatee: ['goatee']
            }
        };
    }

    parseFaceDetails(text) {
        const out = {};
        const words = text.split(/\s+/).filter(Boolean);
        const set = (key, value) => {
            if (this.allowed.get(key)?.has(value)) out[key] = value;
        };
        const facial = this.clothingMatches(words, this.faceVocabulary.facialHair).at(-1);
        if (facial) set('facialHair', facial.value);
        if (/\b(?:clean-shaven|clean shaven|no facial hair)\b/.test(text)) set('facialHair', 'none');
        if (/\bfreckles\b/.test(text)) set('freckles', 'yes');
        // Avatar can only display a tattoo on the forehead.
        if (/\btattoos?\b/.test(text)) {
            set('tattoo', 'yes');
        }
        return out;
    }

    // ACCESSORIES (glasses, hats, scarf, jewelry, bag)
    buildAccessoryRules() {
        for (const [value, words] of Object.entries({
            round:['round glasses'], square:['square glasses'],
            sunglasses:['sunglasses','sun glasses']
        })) {
            const p = this.choices(words);
            this.add('glasses',value,new RegExp(`\\b(?:i wear|i'm wearing|i have on|i have)\\s+(?:${p})\\b`));
        }
        this.add('glasses','none', /\b(?:i don't wear|i'm not wearing|i have no)\s+glasses\b/);
        this.add('hat','beanie', /\b(?:i wear|i'm wearing|i have on)\s+(?:(?:a|my|the|\w+)\s+){0,2}beanie\b/);
        this.add('hat','cap', /\b(?:i wear|i'm wearing|i have on)\s+(?:(?:a|my|the|\w+)\s+){0,2}cap\b/);
        this.add('hat','winter', /\bwinter hat\b/);
        this.add('hat','none', /\b(?:i don't wear|i'm not wearing|i have no)\s+(?:a\s+)?(?:hat|cap|beanie)\b/);

        for (const [type, noun] of Object.entries({scarf:'scarf',watch:'watch',belt:'belt',bag:'(?:bag|handbag)'})) {
            this.add(type, 'yes', new RegExp(`\\b(?:i'm wearing|i wear|i have|i carry|i'm carrying|and|with)\\s+(?:(?:a|my|the|\\w+)\\s+){0,2}${noun}\\b`));
            this.add(type, 'none', new RegExp(`\\b(?:i'm not wearing|i don't wear|i don't have|i have no)\\s+(?:a\\s+)?${noun}\\b`));
        }
        this.add('necklace','beads', /\b(?:i wear|i'm wearing|i have on)\s+(?:(?:a|my)\s+)?(?:bead necklace|beaded necklace|beads|necklace)\b/);
        this.add('necklace','none', /\b(?:i don't wear|i'm not wearing|i have no)\s+(?:a\s+)?necklace\b/);
        this.add('ring','yes', /\b(?:i wear|i'm wearing|i have on)\s+(?:(?:a|my|\w+)\s+){0,2}ring\b/);
        this.add('ring','none', /\b(?:i don't wear|i'm not wearing|i have no)\s+(?:a\s+)?ring\b/);
        this.add('earrings','studs', /\b(?:i wear|i'm wearing|i have on)\s+(?:(?:small|stud)\s+)?(?:stud earrings|earrings)\b/);
        this.add('earrings','single_hoop', /\b(?:i wear|i'm wearing|i have on)\s+(?:(?:one|a|single|gold)\s+){0,2}(?:hoop earring|single hoop)\b/);
        this.add('earrings','none', /\b(?:i don't wear|i'm not wearing|i have no)\s+earrings\b/);

    }

    // FACE DETAILS (facial hair, freckles, tattoos)
    buildFaceDetailRules() {
        this.add('facialHair','mustache', /\b(?:i have|i wear|i've got)\s+(?:a\s+)?(?:mustache|moustache)\b/);
        this.add('facialHair','beard', /\b(?:i have|i wear|i've got)\s+(?:a\s+)?beard\b/);
        this.add('facialHair','goatee', /\b(?:i have|i wear|i've got)\s+(?:a\s+)?goatee\b/);
        this.add('facialHair','none', /\b(?:i have no|i don't have)\s+(?:facial hair|a beard|a mustache|a moustache)\b|\bi'm clean-shaven\b/);
        this.add('freckles','yes', /\b(?:i have|i've got|and|with)\s+freckles\b/);
        this.add('freckles','none', /\b(?:i don't have|i have no)\s+freckles\b/);
        this.add('tattoo','yes', /\b(?:i have|i've got)\s+(?:a\s+)?(?:forehead tattoo|tattoo on my forehead)\b/);
        this.add('tattoo','none', /\b(?:i don't have|i have no)\s+(?:a\s+)?(?:forehead tattoo|tattoo on my forehead)\b/);
    }

    find(sentence) {
        const text = this.normalize(sentence);
        const found = [];
        for (const rule of this.rules) {
            const match = rule.pattern.exec(text);
            if (!match) continue;
            // A simple guard against explicit negatives accidentally matching positive rules.
            const leading = text.slice(Math.max(0, match.index - 45), match.index);
            if (rule.value !== 'none' && /\b(?:don't|not|no|isn't|aren't)\b(?:(?!\band\b|\bbut\b).){0,35}$/.test(leading)) continue;
            found.push({index:match.index,type:rule.type,value:rule.value});
        }
        // One value per characteristic: later, more specific recognition takes precedence.
        const latest = new Map();
        for (const item of found) {
            const prev = latest.get(item.type);
            if (!prev || item.index >= prev.index) latest.set(item.type,item);
        }
        const otherCategories = Object.fromEntries(
            [...latest.values()]
                .sort((a,b) => a.index - b.index)
                .map(({type,value}) => [type,value])
        );
        return {...otherCategories, ...this.parseBasicAppearance(text), ...this.parseClothing(text),
                ...this.parseAccessories(text), ...this.parseFaceDetails(text)};
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = AvatarExpressions;

 