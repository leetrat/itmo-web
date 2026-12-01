import { createGame, hasMoves, move } from "./game.js";
import { loadGame, saveGame } from "./data.js";

const ANIMATION_MS = 150;

const board = document.getElementById("board");
const scoreElement = document.getElementById("score");
const undoButton = document.getElementById("undo-btn");
const overlay = document.getElementById("game-over-overlay");
const overlayRestartButton = document.getElementById("overlay-restart-btn");
const gameOverDialog = document.getElementById("game-over");
const gameOverRestartButton = document.getElementById("game-over-restart-btn");

const cells = [];
const tileElements = new Map();
let tileLayer;

const savedGame = loadGame();
let state = savedGame ? savedGame.game : createGame();
let history = savedGame ? savedGame.history : [];

let isAnimating = false;
let animationTimer = null;
let pendingEffects = null;

if (board) {
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 16; index += 1) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cells.push(cell);
        fragment.appendChild(cell);
    }

    tileLayer = document.createElement("div");
    tileLayer.className = "tile-layer";
    board.append(fragment, tileLayer);
}

function setTilePosition(element, index) {
    element.dataset.index = String(index);
    element.style.setProperty("--row", String(Math.floor(index / 4)));
    element.style.setProperty("--col", String(index % 4));
}

function createTile(index, value) {
    const tile = document.createElement("div");
    tile.className = `tile tile--${value}`;
    tile.textContent = String(value);
    setTilePosition(tile, index);
    tileLayer.appendChild(tile);
    tileElements.set(index, tile);
    return tile;
}

function clearTiles() {
    tileElements.clear();

    if (tileLayer) {
        tileLayer.replaceChildren();
    }
}

function renderTiles(values, effects = {}) {
    const spawned = effects.spawned ?? new Set();
    const merged = effects.merged ?? new Set();

    clearTiles();

    values.forEach((value, index) => {
        if (value === 0) {
            return;
        }

        const tile = createTile(index, value);

        if (spawned.has(index)) {
            tile.classList.add("tile--new");
        }

        if (merged.has(index)) {
            tile.classList.add("tile--merged");
        }
    });
}

function updateScore() {
    if (scoreElement) {
        scoreElement.textContent = String(state.score);
    }
}

function updateUndo() {
    if (undoButton) {
        undoButton.disabled = isAnimating || history.length === 0 || !hasMoves(state);
    }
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

function updateOverlay() {
    if (hasMoves(state)) {
        hideGameOverOverlay();
    } else {
        showGameOverOverlay();
    }
}

function render(effects = {}) {
    renderTiles(state.board, effects);
    updateScore();
    updateUndo();
    updateOverlay();
}

function dedupeMoves(moves) {
    const unique = new Map();

    moves.forEach((item) => {
        unique.set(item.from, item);
    });

    return [...unique.values()];
}

function getEffects(result) {
    const spawned = new Set();
    const merged = new Set();

    result.moves.forEach((item) => {
        if (item.merged || item.removed) {
            merged.add(item.to);
        }
    });

    state.board.forEach((value, index) => {
        if (value !== 0 && result.boardAfterMove[index] === 0) {
            spawned.add(index);
        }
    });

    return { spawned, merged };
}

function finishAnimation() {
    animationTimer = null;
    isAnimating = false;
    render(pendingEffects ?? {});
    pendingEffects = null;
}

function animateMove(result, effects) {
    pendingEffects = effects;

    dedupeMoves(result.moves).forEach((item) => {
        const tile = tileElements.get(item.from);

        if (!tile) {
            return;
        }

        tileElements.delete(item.from);
        tileElements.set(item.to, tile);
        setTilePosition(tile, item.to);
    });

    updateScore();
    isAnimating = true;
    animationTimer = setTimeout(() => finishAnimation(), ANIMATION_MS);
}

function performMove(direction) {
    if (isAnimating || !hasMoves(state) || document.querySelector("dialog[open]")) {
        return;
    }

    const before = state.board;
    const result = move(state, direction);

    if (!result.changed) {
        return;
    }

    history.push({ board: [...before], score: state.score });
    state = result.state;
    saveGame(state, history);
    animateMove(result, getEffects(result));
}

function undo() {
    if (isAnimating || history.length === 0 || !hasMoves(state)) {
        return;
    }

    if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
    }

    state = history.pop();
    saveGame(state, history);
    render();
}

function startNewGame() {
    if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
    }

    state = createGame();
    history = [];
    isAnimating = false;
    pendingEffects = null;
    saveGame(state, history);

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

    window.addEventListener("resize", () => {
        if (isAnimating) {
            if (animationTimer !== null) {
                clearTimeout(animationTimer);
            }
            finishAnimation();
        }
    });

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
saveGame(state, history);
render({ spawned: initialSpawned, merged: new Set() });
