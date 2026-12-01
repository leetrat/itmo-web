const GAME_KEY = "2048_game";
const LEADERBOARD_KEY = "2048_leaderboard";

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

export function loadLeaderboard() {
    const storage = getStorage();

    if (!storage) {
        return [];
    }

    try {
        const raw = storage.getItem(LEADERBOARD_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function addLeaderboardEntry(entry) {
    const storage = getStorage();

    if (!storage) {
        return [];
    }

    try {
        const entries = loadLeaderboard();
        entries.push(entry);
        entries.sort((first, second) => second.score - first.score);
        const top = entries.slice(0, 10);
        storage.setItem(LEADERBOARD_KEY, JSON.stringify(top));
        return top;
    } catch {
        return [];
    }
}
