import { createGame, hasMoves, move } from "./game.js";

const board = document.getElementById("board");
const scoreElement = document.getElementById("score");
const undoButton = document.getElementById("undo-btn");
const overlay = document.getElementById("game-over-overlay");
const overlayRestartButton = document.getElementById("overlay-restart-btn");
const gameOverDialog = document.getElementById("game-over");
const gameOverRestartButton = document.getElementById("game-over-restart-btn");

const cells = [];

let state = createGame();
let history = [];

if (board) {
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 16; index += 1) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cells.push(cell);
        fragment.appendChild(cell);
    }

    board.appendChild(fragment);
}

function isGameOver() {
    return !hasMoves(state);
}

function hideGameOverOverlay() {
    if (overlay) {
        overlay.hidden = true;
    }
}

export function showGameOverOverlay() {
    if (overlay) {
        overlay.hidden = false;
    }
}

function render(effects = {}) {
    const spawned = effects.spawned ?? new Set();
    const merged = effects.merged ?? new Set();

    if (scoreElement) {
        scoreElement.textContent = String(state.score);
    }

    cells.forEach((cell, index) => {
        cell.replaceChildren();

        const value = state.board[index];

        if (value === 0) {
            return;
        }

        const tile = document.createElement("div");
        tile.className = `tile tile--${value}`;
        tile.textContent = String(value);

        if (spawned.has(index)) {
            tile.classList.add("tile--new");
        }

        if (merged.has(index)) {
            tile.classList.add("tile--merged");
        }

        cell.appendChild(tile);
    });

    if (undoButton) {
        undoButton.disabled = history.length === 0 || isGameOver();
    }

    if (isGameOver()) {
        showGameOverOverlay();
    } else {
        hideGameOverOverlay();
    }
}

function getEffects(before, afterMove, afterSpawn) {
    const spawned = new Set();
    const merged = new Set();

    afterSpawn.forEach((value, index) => {
        if (value === 0) {
            return;
        }

        if (afterMove[index] === 0) {
            spawned.add(index);
        } else if (value > afterMove[index]) {
            merged.add(index);
        }
    });

    return { spawned, merged };
}

function performMove(direction) {
    if (isGameOver() || document.querySelector("dialog[open]")) {
        return;
    }

    const before = state.board;
    const result = move(state, direction);

    if (!result.changed) {
        return;
    }

    history.push({ board: [...before], score: state.score });
    state = result.state;

    render(getEffects(before, result.boardAfterMove, state.board));
}

function undo() {
    if (history.length === 0 || isGameOver()) {
        return;
    }

    state = history.pop();
    render();
}

function startNewGame() {
    state = createGame();
    history = [];

    const spawned = new Set();

    state.board.forEach((value, index) => {
        if (value !== 0) {
            spawned.add(index);
        }
    });

    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    render({ spawned, merged: new Set() });
}

function setupEventListeners() {
    const keyDirections = {
        ArrowUp: "up",
        ArrowRight: "right",
        ArrowDown: "down",
        ArrowLeft: "left",
    };

    window.addEventListener("keydown", (event) => {
        const direction = keyDirections[event.key];

        if (!direction || document.querySelector("dialog[open]")) {
            return;
        }

        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
            return;
        }

        event.preventDefault();
        performMove(direction);
    });

    document.querySelectorAll(".mobile-controls button").forEach((button) => {
        button.addEventListener("click", () => performMove(button.dataset.direction));
    });

    if (board) {
        let touchStart = null;

        board.addEventListener(
            "touchstart",
            (event) => {
                const touch = event.touches[0];
                touchStart = { x: touch.clientX, y: touch.clientY };
            },
            { passive: true }
        );

        board.addEventListener(
            "touchend",
            (event) => {
                if (!touchStart) {
                    return;
                }

                const touch = event.changedTouches[0];
                const deltaX = touch.clientX - touchStart.x;
                const deltaY = touch.clientY - touchStart.y;
                touchStart = null;

                if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 30) {
                    return;
                }

                let direction;

                if (Math.abs(deltaX) > Math.abs(deltaY)) {
                    direction = deltaX > 0 ? "right" : "left";
                } else {
                    direction = deltaY > 0 ? "down" : "up";
                }

                performMove(direction);
            },
            { passive: true }
        );
    }

    undoButton?.addEventListener("click", undo);
    overlayRestartButton?.addEventListener("click", startNewGame);
    gameOverRestartButton?.addEventListener("click", startNewGame);
}

const initialSpawned = new Set();

state.board.forEach((value, index) => {
    if (value !== 0) {
        initialSpawned.add(index);
    }
});

setupEventListeners();
render({ spawned: initialSpawned, merged: new Set() });
