'use strict';

/**
 * AboutMyselfNLP — browser-only, zero-server A1 fact extractor.
 * Requires Compromise's global `nlp`, loaded before this file.
 * Does NOT modify PracticeSpeaking or handle appearance.
 * .find(text) returns only confirmed About Myself slots.
 * .inspect(text) returns Compromise's grammatical analysis for debugging.
 *
 * Compromise: https://github.com/spencermountain/compromise (MIT)
 */
class AboutMyselfNLP {
    constructor() {
        if (typeof nlp !== 'function') {
            throw new Error('AboutMyselfNLP: load compromise.min.js before about_myself_nlp.js');
        }
    }

    inspect(text) {
        const doc = nlp(String(text));
        return {
            sentences: doc.sentences().out('array'),
            nouns: doc.nouns().out('array'),
            verbs: doc.verbs().out('array'),
            people: doc.people().out('array'),
            places: doc.places().out('array'),
            terms: doc.terms().json()
        };
    }

    normalize(text) {
        return String(text)
            .replace(/[’‘]/g, "'")
            .replace(/\beveryday\b/gi, 'every day')
            // Keep temporal opening phrases together: 'Every morning, I ...'
            .replace(/\b((?:every|after|before)\s+[^,.!?;]+),\s*(i\b)/gi, '$1 $2')
            .replace(/\s+/g, ' ').trim();
    }

    // Use Compromise to identify sentence boundaries; then separate independent
    // first-person clauses without breaking 'reading and drawing' or place names.
    clauses(text) {
        const source = this.normalize(text);
        const sentences = nlp(source).sentences().out('array');
        const chunks = sentences.length ? sentences : [source];
        return chunks.flatMap(sentence => sentence
            .replace(/[.!?;]+$/g, '')
            .split(/\s*(?:,\s*|\s+)(?:and|but)\s+(?=(?:i\b|i'm\b|my\b))|,\s*(?=(?:i\b|i'm\b|my\b))/i)
            .map(part => part.replace(/^[,;\s]+|[,;\s]+$/g, '').trim())
            .filter(Boolean));
    }

    // Extract a clear slot from a first-person statement.
    // Don't guess when a statement can have several meanings (e.g. "I'm Anna").
    find(text) {
        const result = {};
        for (const clause of this.clauses(text)) {
            this.parseClause(clause, result);
        }
        return result;
    }

    parseClause(clause, result) {
        const s = clause.replace(/[.!?]+$/g, '').trim();
        let m;
        const set = (key, value) => {
            if (typeof value === 'string') value = value.trim().replace(/[,.!?]+$/g, '').trim();
            if (value !== '' && value != null) result[key] = value;
        };

        // "I'm ..." is ambiguous. Use Compromise tags before deciding.
        // The single-word name must be recognized as a person, not merely a noun.
        m = s.match(/^i(?:'m| am)\s+(.+)$/i);
        if (m) {
            const description = m[1].trim();

            // Age without "years old" is still unambiguous when numeric.
            if (/^\d{1,3}$/.test(description)) {
                const age = Number(description);
                if (age >= 1 && age <= 120) return set('age', age);
            }

            // "I'm a teacher" / "I'm an engineer": occupation nouns.
            // Do not confuse an appearance description with a profession.
            const occupation = description.match(/^(?:a|an)\s+(.+)$/i);
            if (occupation) {
                const subject = occupation[1].trim();
                const doc = nlp(subject);
                const appearanceNouns = /^(?:child|kid|teenager|adult|senior|boy|girl|man|woman|person)$/i;
                if (!appearanceNouns.test(subject) &&
                    doc.has('#Noun') && !doc.has('#Adjective') &&
                    !doc.has('#Person') && !doc.has('#Place')) {
                    return set('job', subject);
                }
            }

            // "I'm Anna" — only a single known first name.
            // Unknown names are left unfilled rather than guessed.
            if (/^[\p{L}][\p{L}'-]*$/u.test(description)) {
                const doc = nlp(description);
                if (doc.has('#FirstName') || doc.has('#Person')) {
                    return set('name', description);
                }
            }
        }

        // name — explicit naming phrases always take priority over guesses.
        m = s.match(/^(?:my name is|you can call me|please call me|people call me|i'm called|i am called)\s+([\p{L}][\p{L}'-]*)$/iu);
        if (m) return set('name', m[1]);

        // age — numeric only: unambiguous, unlike "I'm ...".
        m = s.match(/^(?:i'm|i am)\s+(\d{1,3})\s+years?\s+old$|^my age is\s+(\d{1,3})$/i);
        if (m) return set('age', Number(m[1] || m[2]));

        // origin
        m = s.match(/^(?:i'm|i am)\s+(?:originally\s+)?from\s+(.+)$|^i come from\s+(.+)$/i);
        if (m) return set('from', m[1] || m[2]);

        // residence + housemates, any destination (no city dictionary).
        m = s.match(/^i live in\s+(.+?)\s+with\s+(.+)$/i);
        if (m) {
            set('live', m[1]);
            set('liveWith', m[2]);
            return;
        }
        m = s.match(/^(?:i live in|i'm living in|i am living in|my home is in)\s+(.+)$/i);
        if (m) return set('live', m[1]);
        m = s.match(/^i live with\s+(.+)$/i);
        if (m) return set('liveWith', m[1]);
        if (/^i live alone$/i.test(s)) return set('liveWith', 'alone');

        // work: 'as' is an occupation; 'in/at/for' is the work context.
        m = s.match(/^i work as (?:a|an)\s+(.+)$|^my occupation is\s+(.+)$/i);
        if (m) return set('job', m[1] || m[2]);
        m = s.match(/^i (?:study|go to school|work (?:in|at|for|from))\b.*$/i);
        if (m) return set('workStudy', s.replace(/^i\s+/i, ''));

        // likes — free-form complements, not predefined hobby nouns.
        m = s.match(/^i\s+(?:really\s+)?(?:like|love|enjoy)\s+(.+)$|^my (?:favourite|favorite) hobby is\s+(.+)$|^my hobby is\s+(.+)$/i);
        if (m) return set('likes', m[1] || m[2] || m[3]);

        // routine — keep the full clause, arbitrary times/events/actions.
        if (/^i\s+(?:usually|often|sometimes|always)\b.+/i.test(s) ||
            /^(?:every|after|before)\s+.+?,?\s+i\s+.+/i.test(s) ||
            /^i\s+.+\s+(?:every|after|before)\s+.+/i.test(s)) {
            return set('routine', s);
        }

        // family — avoid treating arbitrary 'I have ...' as family.
        m = s.match(/^(?:i have|i have got|i've got)\s+(.+\b(?:brothers?|sisters?|children|kids)\b(?:.+)?)$/i);
        if (m) return set('family', m[1]);
        if (/^(?:i'm|i am) an only child$/i.test(s)) return set('family', 'only child');

        // languages
        m = s.match(/^i (?:can speak|speak)\s+(.+)$|^my (?:native|first) language is\s+(.+)$|^i'm learning\s+(.+)$/i);
        if (m) return set('languages', m[1] || m[2] || `learning ${m[3]}`);
    }
}

// Optional: available as window.AboutMyselfNLP in classic scripts.
if (typeof window !== 'undefined') window.AboutMyselfNLP = AboutMyselfNLP;
if (typeof module !== 'undefined' && module.exports) module.exports = AboutMyselfNLP;