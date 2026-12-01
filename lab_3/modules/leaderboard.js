import { addLeaderboardEntry, loadLeaderboard } from "./data.js";

const elements = {
    button: document.getElementById("leaderboard-btn"),
    dialog: document.getElementById("leaderboard"),
    closeButton: document.getElementById("leaderboard-close-btn"),
    body: document.getElementById("leaderboard-body"),
    message: document.getElementById("game-over-message"),
    savePanel: document.getElementById("save-score"),
    nameInput: document.getElementById("player-name"),
    saveButton: document.getElementById("overlay-save-btn"),
};

export function resetScoreSave() {
    if (elements.message) elements.message.textContent = "Игра окончена";
    if (elements.savePanel) elements.savePanel.hidden = false;

    if (!elements.nameInput)
        return;

    elements.nameInput.value = "";
    elements.nameInput.readOnly = false;

    if (elements.saveButton)
        elements.saveButton.disabled = false;
}

function saveScore(getScore) {
    if (!elements.nameInput || elements.nameInput.readOnly)
        return;

    const name = elements.nameInput.value.trim();

    if (!name)
        return;

    addLeaderboardEntry({
        name,
        score: getScore(),
        date: new Date().toLocaleDateString("ru-RU"),
    });

    if (elements.savePanel) elements.savePanel.hidden = true;
    if (elements.message) elements.message.textContent = "Ваш рекорд сохранен";

    elements.nameInput.readOnly = true;

    if (elements.saveButton)
        elements.saveButton.disabled = true;
}

function createLeaderboardRow(entry) {
    const row = document.createElement("tr");

    [entry.name, String(entry.score), entry.date].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    return row;
}

function renderLeaderboard() {
    if (!elements.body)
        return;

    const entries = loadLeaderboard();
    elements.body.replaceChildren();

    if (entries.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 3;
        cell.textContent = "Рекордов пока нет";
        row.appendChild(cell);
        elements.body.appendChild(row);
        return;
    }

    entries.forEach((entry) => {
        elements.body.appendChild(createLeaderboardRow(entry));
    });
}

function openLeaderboard() {
    renderLeaderboard();

    if (elements.dialog && !elements.dialog.open)
        elements.dialog.showModal();
}

function closeLeaderboard() {
    elements.dialog?.close();
}

export function setupLeaderboard(getScore) {
    elements.saveButton?.addEventListener("click", () => saveScore(getScore));
    elements.button?.addEventListener("click", openLeaderboard);
    elements.closeButton?.addEventListener("click", closeLeaderboard);
    elements.dialog?.addEventListener("click", (event) => {
        if (event.target === elements.dialog) closeLeaderboard();
    });
}
