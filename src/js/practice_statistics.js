'use strict';

class PracticeStatistics {
    #container = null;
    #practices = [];

    constructor(container, practices = []) {
        this.#container = container;
        this.#practices = practices;

        for (const [title, practice] of this.#practices) {
            practice.attachStatistics(() => this.render());
        }

        this.render();
    }

    render() {
        let total = 0;
        let completed = 0;

        const rows = this.#practices.map(([title, practice]) => {
            const result = practice.getStatistics();

            total += result.total;
            completed += result.completed;

            return `
                <tr>
                    <td>${title}</td>
                    <td>${result.completed} / ${result.total}</td>
                    <td>
                        <div class="practice-progress-track">
                            <div class="practice-progress-bar"
                                 style="width: ${result.percent}%">
                            </div>
                        </div>
                    </td>
                    <td>${result.percent}%</td>
                </tr>
            `;
        }).join('');

        const percent = total > 0
            ? Math.floor(completed / total * 100)
            : 0;

        this.#container.innerHTML = `
            <table class="practice-statistics">
                <thead>
                    <tr>
                        <th>Exercise</th>
                        <th>Completed</th>
                        <th>Progress</th>
                        <th>%</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                    <tr>
                        <td><b>Total</b></td>
                        <td><b>${completed} / ${total}</b></td>
                        <td>
                            <div class="practice-progress-track">
                                <div class="practice-progress-bar"
                                     style="width: ${percent}%">
                                </div>
                            </div>
                        </td>
                        <td><b>${percent}%</b></td>
                    </tr>
                </tbody>
            </table>
        `;
    }
}