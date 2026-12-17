'use strict';

class DailyReward {
    static #mounted = new WeakSet();
    static #keyPrefix = 'grammar_of_english.daily_reward.v1:';

    // A fixed 365-day calendar: leap day shares 28 February.
    static dayOfYear(date) {
        const [year, month, day] = date.split('-').map(Number);
        if (!year || month < 1 || month > 12 || day < 1 || day > 31) {
            throw new RangeError('Invalid reward date');
        }
        const days = [31,28,31,30,31,30,31,31,30,31,30,31];
        return days.slice(0, month - 1).reduce((sum, n) => sum + n, 0)
            + (month === 2 ? Math.min(day, 28) : day);
    }

    static async #decrypt(day) {
        const bytes = Uint8Array.from(atob(british_jokes[day - 1]), c => c.charCodeAt(0));
        const hash = await crypto.subtle.digest('SHA-256',
            new TextEncoder().encode(this.#keyPrefix + day));
        const key = await crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['decrypt']);
        const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes.slice(0, 12)},
            key, bytes.slice(12));
        return new TextDecoder('utf-8', {fatal: true}).decode(plain);
    }

    static mount(container = document.getElementById('daily_reward')) {
        if (!container || this.#mounted.has(container)) return;
        this.#mounted.add(container);
        container.setAttribute('aria-live', 'polite');
        const message = document.createElement('p');
        message.style.whiteSpace = 'pre-wrap';
        container.replaceChildren(message);
        let revision = 0;
        let rendered = '';
        const refresh = async () => {
            const current = ++revision;
            try {
                const today = DailyActivity.getToday();
                // Do not unlock on a rounded percentage.
                const earned = today.percent === 100 &&
                    ['grammar','en_to_ru','ru_to_en','associations','speaking','plans']
                        .every(key => today.counts[key] >= today.goals[key]);
                if (!earned) {
                    message.classList.remove('daily-joke');
                    rendered = '';
                    message.textContent = "You haven't earned your gift yet. Complete 100% of your daily activity to unlock today's joke.";
                    return;
                }
                if (rendered === today.date) return;
                message.textContent = '';
                const joke = await this.#decrypt(this.dayOfYear(today.date));
                if (current !== revision) return;
                message.textContent = joke;
                message.classList.add('daily-joke');
                rendered = today.date;
            } catch (error) {
                if (current !== revision) return;
                rendered = '';
                message.textContent = 'The daily joke could not be loaded.';
                console.error('DailyReward:', error);
            }
        };
        DailyActivity.subscribe(refresh);
        refresh();
    }
}