const GAME_KEY = "2048game";

function getStorage() {
    try {
        return globalThis.localStorage ?? null;
    } catch {
        return null;
    }
}

export function loadGame() {
    const storage = getStorage();

    if (!storage) {
        return null;
    }

    try {
        const raw = storage.getItem(GAME_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function saveGame(game, history = []) {
    const storage = getStorage();

    if (!storage) {
        return;
    }

    try {
        storage.setItem(GAME_KEY, JSON.stringify({ game, history }));
    } catch {}
}

export function clearGame() {
    const storage = getStorage();

    if (!storage) {
        return;
    }

    try {
        storage.removeItem(GAME_KEY);
    } catch {}
}
