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

    // Add your own pattern. Pattern must not use g / y flags. 
    add(type, value, pattern) {
        if (!this.allowed.has(type) || !this.allowed.get(type).has(value)) {
            throw new Error(`Unknown avatar property: ${type}=${value}`);
        }
        if (!(pattern instanceof RegExp)) pattern = new RegExp(pattern, 'i');
        this.rules.push({ type, value, pattern: new RegExp(pattern.source, 'i') });
    }

    // Escaped word alternatives (for both user-defined and built-in vocabularies). 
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
        this.buildAccessoryRules();
        this.buildFaceDetailRules();
    }

    // AGE, HEIGHT, BODY, SKIN, EYES, HAIR
    buildBasicAppearanceRules(hairColors) {
        const age = {
            child:['child','kid','little boy','little girl'],
            teenager:['teenager','teen','teenage boy','teenage girl'],
            adult:['adult','grown-up','grown up'],
            senior:['senior','senior citizen','elderly person','older person','old man','old woman']
        };
        for (const [value, variants] of Object.entries(age)) {
            for (const word of variants) {
                this.add('age', value, new RegExp(`\\bi'm\\s+(?:(?:a|an)\\s+)?(?:(?:young|tall|short|slim|strong|older|little)\\s+)?${this.choices([word])}\\b`));
            }
        }
        this.add('age','teenager', /\bi'm in my teens\b/);
        this.add('age','senior', /\bi'm elderly\b/);

        for (const value of ['short','tall']) {
            this.add('height', value, new RegExp(`\\bi'm\\s+(?:(?:very|quite|really|rather|a|an)\\s+){0,2}${value}\\b`));
            this.add('height', value, new RegExp(`\\bmy height is\\s+${value}\\b`));
        }
        this.add('height','average', /\b(?:i'm|i am)\s+(?:of\s+)?(?:an?\s+)?(?:average|medium)\s+height\b|\bmy height is average\b/);

        const bodies = {
            slim:['slim','thin','skinny'],
            average:['average build','medium build'],
            chubby:['chubby','overweight','plump'],
            strong:['strong','muscular','athletic','well-built']
        };
        for (const [value, variants] of Object.entries(bodies)) {
            const p = this.choices(variants);
            this.add('bodyType', value, new RegExp(`\\b(?:i'm|i look|my body is|i have a|i have an)\\s+(?:(?:very|quite|really|a|an)\\s+){0,2}(?:${p})\\b`));
            this.add('bodyType', value, new RegExp(`\\b(?:and|but)\\s+(?:${p})\\b`));
        }
        this.addDescriptor('skin', {light:['light','fair'],medium:['medium','tan','tanned'],dark:['dark']}, ['skin','skin tone','complexion']);
        this.buildEyeRules();
        this.addDescriptor('hair', hairColors, ['hair','hair color','hair colour']);
        this.buildHairstyleRules(hairColors);
        this.buildBasicCombinations(hairColors);

    }

    // Natural combinations of several Basic appearance properties.
    // Each pattern assigns ONE property; find() merges all matches into {type: value}.
    buildBasicCombinations(hairColors) {
        const height = {short:['short'], tall:['tall']};
        const builds = {
            slim:['slim','thin','skinny'],
            average:['average build','medium build'],
            chubby:['chubby','overweight','plump'],
            strong:['strong','muscular','athletic','well-built']
        };
        const ages = ['child','kid','teenager','teen','adult','grown-up','grown up',
                      'senior','senior citizen','older person','old man','old woman'];
        const ageWord = this.choices(ages);
        const bodyWord = this.choices(Object.values(builds).flat());
        const heightWord = 'short|tall';
        const filler = '(?:(?:very|quite|really|rather)\\s+)?';

        // "I'm tall and slim", "I'm a tall slim adult", "I'm a slim, tall adult".
        // Limit to self-description (not "short sleeves", "long hair", etc.).
        for (const [value, words] of Object.entries(height)) {
            const word = this.choices(words);
            this.add('height', value, new RegExp(
                `\\bi'm\\s+(?:(?:a|an)\\s+)?${filler}(?:${word})\\s+(?:and\\s+)?${filler}(?:${bodyWord}|${ageWord})\\b`
            ));
            this.add('height', value, new RegExp(
                `\\bi'm\\s+(?:(?:a|an)\\s+)?${filler}(?:${bodyWord})\\s+(?:and\\s+)?${filler}(?:${word})(?=\\s+(?:${ageWord})\\b|\\s*(?:$|and\\b|but\\b))`
            ));
        }
        for (const [value, words] of Object.entries(builds)) {
            const word = this.choices(words);
            this.add('bodyType', value, new RegExp(
                `\\bi'm\\s+(?:(?:a|an)\\s+)?${filler}(?:${heightWord})\\s+(?:and\\s+)?${filler}(?:${word})\\b`
            ));
            this.add('bodyType', value, new RegExp(
                `\\bi'm\\s+(?:(?:a|an)\\s+)?${filler}(?:${word})\\s+(?:and\\s+)?${filler}(?:${heightWord})\\b`
            ));
            // "I'm an adult with a slim build" / "I have a strong build".
            this.add('bodyType', value, new RegExp(
                `\\b(?:i have|with)\\s+(?:a|an)\\s+(?:${word})\\s+build\\b`
            ));
        }

        // "I'm a tall, slim adult": age is detected even with two adjectives.
        for (const [value, words] of Object.entries({
            child:['child','kid','little boy','little girl'],
            teenager:['teenager','teen','teenage boy','teenage girl'],
            adult:['adult','grown-up','grown up'],
            senior:['senior','senior citizen','older person','old man','old woman']
        })) {
            const age = this.choices(words);
            this.add('age', value, new RegExp(
                `\\bi'm\\s+(?:(?:a|an)\\s+)?(?:(?:${heightWord}|${bodyWord}|young|older|little)\\s+(?:and\\s+)?){1,3}(?:${age})\\b`
            ));
        }

        // "My hair is long and brown", "My hair is curly and blonde".
        // These are separated by "and" but still refer to the SAME noun: hair.
        const hairColorWords = this.choices(Object.values(hairColors).flat());
        const styles = {short:'short',long:'long',curly:'curly',spiky:'spiky'};
        for (const [value, word] of Object.entries(styles)) {
            this.add('hairstyle', value, new RegExp(
                `\\bmy hair is\\s+(?:${word})\\s+and\\s+(?:${hairColorWords})\\b`
            ));
            this.add('hairstyle', value, new RegExp(
                `\\bmy hair is\\s+(?:${hairColorWords})\\s+and\\s+(?:${word})\\b`
            ));
        }
        for (const [value, words] of Object.entries(hairColors)) {
            if (!this.allowed.get('hair')?.has(value)) continue;
            const color = this.choices(words);
            this.add('hair', value, new RegExp(
                `\\bmy hair is\\s+(?:${this.choices(Object.values(styles))})\\s+and\\s+(?:${color})\\b`
            ));
            this.add('hair', value, new RegExp(
                `\\bmy hair is\\s+(?:${color})\\s+and\\s+(?:${this.choices(Object.values(styles))})\\b`
            ));
        }

        // "I have long curly brown hair" — choose curly as the hairstyle.
        for (const [value, style] of Object.entries({curly:'curly',spiky:'spiky'})) {
            this.add('hairstyle', value, new RegExp(
                `\\b(?:short|long)\\s+${style}\\s+(?:(?:${hairColorWords})\\s+)?hair\\b`
            ));
        }
        // "I have big green eyes" and "I have green big eyes" already work in buildEyeRules().
    }

    // Eyes: independently recognize color and size, in either adjective order.
    buildEyeRules() {
        const eyeColors = { blue:['blue'], green:['green'], brown:['brown','dark'], gray:['gray'], black: ['black'] };
        const eyeSizes = { small:['small','little'], medium:['medium','average sized'], big:['big','large'] };
        const sizeWords = this.choices(Object.values(eyeSizes).flat());
        const colorWords = this.choices(Object.values(eyeColors).flat());

        for (const [value, words] of Object.entries(eyeColors)) {
            if (!this.allowed.get('eyes')?.has(value)) continue;
            const color = this.choices(words);
            // "blue eyes", "blue big eyes", "big blue eyes"
            this.add('eyes', value, new RegExp(`\\b(?:${color})(?:\\s+(?:${sizeWords}))?\\s+eyes\\b`));
            this.add('eyes', value, new RegExp(`\\b(?:${sizeWords})\\s+(?:${color})\\s+eyes\\b`));
            this.add('eyes', value, new RegExp(`\\b(?:my\\s+)?(?:eyes|eye color|eye colour)\\s+(?:are|is|look|looks|color is|colour is)\\s+(?:${color})\\b`));
        }
        // "My eyes are big and green" / "My eyes are green and big".
        for (const [value, words] of Object.entries(eyeColors)) {
            if (!this.allowed.get('eyes')?.has(value)) continue;
            const color = this.choices(words);
            this.add('eyes', value, new RegExp(`\\bmy eyes are\\s+(?:${sizeWords})\\s+and\\s+(?:${color})\\b`));
        }
        for (const [value, words] of Object.entries(eyeSizes)) {
            const size = this.choices(words);
            // "big eyes", "dark big eyes", "big blue eyes"
            this.add('eyeSize', value, new RegExp(`\\b(?:${size})(?:\\s+(?:${colorWords}))?\\s+eyes\\b`));
            this.add('eyeSize', value, new RegExp(`\\b(?:${colorWords})\\s+(?:${size})\\s+eyes\\b`));
            this.add('eyeSize', value, new RegExp(`\\bmy eyes are (?:very\\s+)?(?:${size})\\b`));
            this.add('eyeSize', value, new RegExp(`\\bmy eyes are\\s+(?:${colorWords})\\s+and\\s+(?:${size})\\b`));
        }
    }

    // Hairstyle phrases and their synonyms.
    buildHairstyleRules(hairColors) {
        const hairstyles = {
            short:['short hair','short haircut'], side_part:['side part','side parting'],
            spiky:['spiky hair','spiky hairstyle'], curly:['curly hair','curls'],
            long:['long hair'], bob:['bob haircut','bob hairstyle','a bob'],
            ponytail:['ponytail','pony tail'], afro:['afro'],
            mohawk:['mohawk'], bald:['bald','no hair']
        };
        for (const [value, phrases] of Object.entries(hairstyles)) {
            for (const phrase of phrases) {
                const p = this.choices([phrase]);
                this.add('hairstyle', value, new RegExp(`\\b(?:i have|i'm|my hair is|i wear|i've got|i have a|i have an)\\s+(?:(?:a|an)\\s+)?(?:${p})\\b`));
                // Common short forms: "I have long black hair", "I have curly brown hair".
                if (['short','long','curly','spiky'].includes(value)) {
                    const adj = {short:'short',long:'long',curly:'curly',spiky:'spiky'}[value];
                    this.add('hairstyle',value,new RegExp(`\\b${adj}\\s+(?:(?:${this.choices(Object.values(hairColors).flat())})\\s+)?hair\\b`));
                }
            }
        }
        // Additional natural descriptions.
        for (const [value, adjective] of Object.entries({short:'short',long:'long',curly:'curly',spiky:'spiky'})) {
            this.add('hairstyle',value,new RegExp(`\\bmy hair is\\s+(?:very\\s+)?${adjective}\\b`));
        }
        this.add('hairstyle','ponytail', /\bi (?:usually )?wear my hair in a pony ?tail\b/);
        // Approximation: shoulder-length hair is represented by the existing 'long' style.
        this.add('hairstyle','long', /\bshoulder[- ]length hair\b/);
        this.add('hairstyle','bald', /\bi'm bald\b/);

    }

    // CLOTHING (top, colors, patterns, sleeves, bottom, socks, shoes)
    buildClothingRules(clothColors) {
        const tops = {
            tanktop:['tank top','vest top'], tshirt:['t-shirt','t shirt','tee shirt','tee'],
            sweater:['sweater','jumper','pullover'], hoodie:['hoodie'],
            shirt:['shirt','button-up shirt'], jacket:['jacket'], dress:['dress']
        };
        for (const [value, phrases] of Object.entries(tops)) {
            const p = this.choices(phrases);
            this.add('clothing', value, new RegExp(`\\b(?:i'm wearing|i wear|i have on|my top is|i have a|i have an)\\s+(?:(?:a|an|the)\\s+)?(?:\\w+\\s+){0,3}(?:${p})\\b`));
        }
        this.addDescriptor('clothes',clothColors,['t-shirt','t shirt','tee','shirt','sweater','jumper','hoodie','top','blouse','dress','jacket']);
        this.addDescriptor('coatColor',clothColors,['coat','overcoat']);
        this.addDescriptor('bottomColor',clothColors,['jeans','trousers','pants','shorts','skirt']);
        this.addDescriptor('shoeColor',clothColors,['shoes','sneakers','trainers','boots','flats']);
        this.addDescriptor('hatColor',clothColors,['hat','cap','beanie']);
        this.addDescriptor('sockColor',clothColors,['socks']);
        this.addDescriptor('scarfColor',clothColors,['scarf']);
        this.addDescriptor('bagColor',clothColors,['bag','handbag']);

        for (const [value, labels] of Object.entries({
            striped:['striped','stripes'], checked:['checked','checkered'],
            spotted:['spotted','polka dot','polka-dot'], plain:['plain','solid color','solid colour']
        })) {
            this.add('pattern',value,new RegExp(`\\b(?:${this.choices(labels)})\\s+(?:t-shirt|shirt|sweater|hoodie|top|dress|jacket)\\b`));
            this.add('pattern',value,new RegExp(`\\b(?:my|the)\\s+(?:t-shirt|shirt|sweater|hoodie|top|dress|jacket)\\s+is\\s+(?:${this.choices(labels)})\\b`));
        }
        this.add('sleeves','short', /\bshort[- ]sleeved\b|\bshort sleeves\b/);
        this.add('sleeves','long', /\blong[- ]sleeved\b|\blong sleeves\b/);
        this.add('outerwear','short', /\bshort coat\b/);
        this.add('outerwear','long', /\blong coat\b/);
        this.add('outerwear','none', /\b(?:i'm not wearing|i don't wear|i have no)\s+(?:a\s+)?coat\b/);
        for (const [value, words] of Object.entries({
            jeans:['jeans'],trousers:['trousers','pants'],shorts:['shorts'],skirt:['skirt']
        })) {
            this.add('bottom',value,new RegExp(`\\b(?:i'm wearing|i wear|i have on|i've got on|and|with)\\s+(?:(?:a|some|my|the)\\s+)?(?:\\w+\\s+){0,2}(?:${this.choices(words)})\\b`));
        }
        this.add('bottomLength','short', /\bshort skirt\b|\bmy skirt is short\b/);
        this.add('bottomLength','long', /\blong skirt\b|\bmy skirt is long\b/);
        this.add('socks','yes', /\b(?:i'm wearing|i wear|i have on)\s+(?:(?:\w+)\s+){0,2}socks\b/);
        this.add('socks','none', /\b(?:i'm not wearing|i don't wear|i have no)\s+socks\b/);
        for (const [value, words] of Object.entries({
            sneakers:['sneakers','trainers'],boots:['boots'],flats:['flats','flat shoes']
        })) {
            this.add('shoes',value,new RegExp(`\\b(?:i'm wearing|i wear|i have on|and|with)\\s+(?:(?:a|some|my)\\s+)?(?:\\w+\\s+){0,2}(?:${this.choices(words)})\\b`));
        }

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
        return Object.fromEntries(
            [...latest.values()]
                .sort((a,b) => a.index - b.index)
                .map(({type,value}) => [type,value])
        );
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = AvatarExpressions;

 

 

