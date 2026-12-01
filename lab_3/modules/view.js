import { createGame, hasMoves, move } from "./game.js";
import { addLeaderboardEntry, loadGame, loadLeaderboard, saveGame } from "./data.js";

const ANIMATION_MS = 150;
const SWIPE_MIN_DISTANCE = 30;

const elements = {
    board: document.getElementById("board"),
    score: document.getElementById("score"),
    undoButton: document.getElementById("undo-btn"),
    overlay: document.getElementById("game-over-overlay"),
    overlayRestartButton: document.getElementById("overlay-restart-btn"),
    leaderboardButton: document.getElementById("leaderboard-btn"),
    leaderboardDialog: document.getElementById("leaderboard"),
    leaderboardCloseButton: document.getElementById("leaderboard-close-btn"),
    leaderboardBody: document.getElementById("leaderboard-body"),
    playerNameInput: document.getElementById("player-name"),
    saveScoreButton: document.getElementById("overlay-save-btn"),
};

const keyDirections = {
    ArrowUp: "up",
    ArrowRight: "right",
    ArrowDown: "down",
    ArrowLeft: "left",
};

const cells = [];
const tileElements = new Map();

let tileLayer;

const savedGame = loadGame();
let state = savedGame ? savedGame.game : createGame();
let history = savedGame ? savedGame.history : [];

let isAnimating = false;
let animationTimer = null;
let pendingEffects = null;

function hasOpenDialog() {
    return Boolean(document.querySelector("dialog[open]"));
}

function stopAnimation() {
    if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
    }

    isAnimating = false;
}

function spawnedIndices(board) {
    const spawned = new Set();

    board.forEach((value, index) => {
        if (value !== 0) {
            spawned.add(index);
        }
    });

    return spawned;
}

function buildBoard() {
    if (!elements.board) {
        return;
    }

    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 16; index += 1) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cells.push(cell);
        fragment.appendChild(cell);
    }

    tileLayer = document.createElement("div");
    tileLayer.className = "tile-layer";
    elements.board.append(fragment, tileLayer);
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
    tileLayer?.replaceChildren();
}

function renderTiles(values, effects) {
    clearTiles();

    values.forEach((value, index) => {
        if (value === 0) {
            return;
        }

        const tile = createTile(index, value);

        if (effects.spawned.has(index)) {
            tile.classList.add("tile--new");
        }

        if (effects.merged.has(index)) {
            tile.classList.add("tile--merged");
        }
    });
}

function updateScore() {
    if (elements.score) {
        elements.score.textContent = String(state.score);
    }
}

function updateUndo() {
    if (elements.undoButton) {
        elements.undoButton.disabled = isAnimating || history.length === 0 || !hasMoves(state);
    }
}

function setOverlayVisible(visible) {
    if (elements.overlay) {
        elements.overlay.hidden = !visible;
    }
}

export function showGameOverOverlay() {
    setOverlayVisible(true);
}

function updateOverlay() {
    setOverlayVisible(!hasMoves(state));
}

function render(effects = { spawned: new Set(), merged: new Set() }) {
    renderTiles(state.board, {
        spawned: effects.spawned ?? new Set(),
        merged: effects.merged ?? new Set(),
    });
    updateScore();
    updateUndo();
    updateOverlay();
}

function uniqueMoves(moves) {
    const unique = new Map();

    moves.forEach((item) => {
        unique.set(item.from, item);
    });

    return [...unique.values()];
}

function getEffects(result) {
    const spawned = spawnedIndices(state.board);
    const merged = new Set();

    result.moves.forEach((item) => {
        if (item.merged || item.removed) {
            merged.add(item.to);
        }
    });

    state.board.forEach((value, index) => {
        if (value !== 0 && result.boardAfterMove[index] !== 0) {
            spawned.delete(index);
        }
    });

    return { spawned, merged };
}

function finishAnimation() {
    const effects = pendingEffects ?? {};

    stopAnimation();
    pendingEffects = null;
    render(effects);
}

function animateMove(result, effects) {
    pendingEffects = effects;

    uniqueMoves(result.moves).forEach((item) => {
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
    animationTimer = setTimeout(finishAnimation, ANIMATION_MS);
}

function performMove(direction) {
    if (isAnimating || !hasMoves(state) || hasOpenDialog())
        return;

    const before = state.board;
    const result = move(state, direction);

    if (!result.changed)
        return;

    history.push({ board: [...before], score: state.score });
    state = result.state;
    saveGame(state, history);
    animateMove(result, getEffects(result));
}

function undo() {
    if (isAnimating || history.length === 0 || !hasMoves(state))
        return;

    stopAnimation();
    state = history.pop();
    saveGame(state, history);
    render();
}

function resetScoreSave() {
  if (!elements.playerNameInput)
      return;

    elements.playerNameInput.value = "";
    elements.playerNameInput.classList.remove("saved");
    elements.playerNameInput.readOnly = false;

    if (elements.saveScoreButton)
        elements.saveScoreButton.disabled = false;
}

function saveScore() {
    if (!elements.playerNameInput || elements.playerNameInput.readOnly)
        return;

    const name = elements.playerNameInput.value.trim();

    if (!name)
        return;

    addLeaderboardEntry({
        name,
        score: state.score,
        date: new Date().toLocaleDateString("ru-RU"),
    });

    elements.playerNameInput.value = "Сохранено!";
    elements.playerNameInput.classList.add("saved");
    elements.playerNameInput.readOnly = true;

    if (elements.saveScoreButton)
        elements.saveScoreButton.disabled = true;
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
    if (!elements.leaderboardBody)
        return;

    const entries = loadLeaderboard();
    elements.leaderboardBody.replaceChildren();

    if (entries.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 3;
        cell.textContent = "Рекордов пока нет";
        row.appendChild(cell);
        elements.leaderboardBody.appendChild(row);
        return;
    }

    entries.forEach((entry) => {
        elements.leaderboardBody.appendChild(createLeaderboardRow(entry));
    });
}

function openLeaderboard() {
    renderLeaderboard();

    if (elements.leaderboardDialog && !elements.leaderboardDialog.open)
        elements.leaderboardDialog.showModal();
}

function closeLeaderboard() {
    elements.leaderboardDialog?.close();
}

function startNewGame() {
    stopAnimation();
    pendingEffects = null;
    resetScoreSave();
    state = createGame();
    history = [];
    saveGame(state, history);

    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    render({ spawned: spawnedIndices(state.board), merged: new Set() });
}

function setupEventListeners() {
    // клавиатура
    (() => {
        window.addEventListener("keydown", (event) => {
            const direction = keyDirections[event.key];

            if (!direction || hasOpenDialog()) {
                return;
            }

            if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
                return;
            }

            event.preventDefault();
            performMove(direction);
        });
    })();

    // кнопки
    (() => {
        document.querySelectorAll(".mobile-controls button").forEach((button) => {
            button.addEventListener("click", () => performMove(button.dataset.direction));
        });
    })();

    // свайпы
    (() => {
        if (!elements.board)
            return;

        const getSwipeDirection = (deltaX, deltaY) => {
            if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_MIN_DISTANCE)
                return null;

            if (Math.abs(deltaX) > Math.abs(deltaY))
                return deltaX > 0 ? "right" : "left";

            return deltaY > 0 ? "down" : "up";
        };

        let touchStart = null;

        elements.board.addEventListener(
            "touchstart",
            (event) => {
                const touch = event.touches[0];
                touchStart = { x: touch.clientX, y: touch.clientY };
            },
            { passive: true }
        );

        elements.board.addEventListener(
            "touchend",
            (event) => {
                if (!touchStart) {
                    return;
                }

                const touch = event.changedTouches[0];
                const direction = getSwipeDirection(
                    touch.clientX - touchStart.x,
                    touch.clientY - touchStart.y
                );
                touchStart = null;

                if (direction) {
                    performMove(direction);
                }
            },
            { passive: true }
        );
    })();

    // ресайз
    (() => {
        window.addEventListener("resize", () => {
            if (isAnimating) {
                finishAnimation();
            }
        });
    })();

    elements.undoButton?.addEventListener("click", undo);
    elements.overlayRestartButton?.addEventListener("click", startNewGame);
    elements.saveScoreButton?.addEventListener("click", saveScore);
    elements.leaderboardButton?.addEventListener("click", openLeaderboard);
    elements.leaderboardCloseButton?.addEventListener("click", closeLeaderboard);
    elements.leaderboardDialog?.addEventListener("click", (event) => {
        if (event.target === elements.leaderboardDialog) {
            closeLeaderboard();
        }
    });
}

buildBoard();
setupEventListeners();
saveGame(state, history);
render({ spawned: spawnedIndices(state.board), merged: new Set() });
