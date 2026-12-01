export const SIZE = 4;

export function createEmptyBoard() {
    return Array(SIZE * SIZE).fill(0);
}

function emptyCells(board) {
    const empty = [];

    board.forEach((value, index) => {
        if (value === 0) {
            empty.push(index);
        }
    });

    return empty;
}

function addRandomTiles(board, count) {
    const next = [...board];

    for (let step = 0; step < count; step += 1) {
        const empty = emptyCells(next);

        if (empty.length === 0) {
            break;
        }

        next[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
    }

    return next;
}

export function createGame() {
    const count = 1 + Math.floor(Math.random() * 3);
    const board = addRandomTiles(createEmptyBoard(), count);

    return { board, score: 0 };
}

function lineIndices(direction, line) {
    const indices = [];

    for (let position = 0; position < SIZE; position += 1) {
        if (direction === "left") {
            indices.push(line * SIZE + position);
        } else if (direction === "right") {
            indices.push(line * SIZE + (SIZE - 1 - position));
        } else if (direction === "up") {
            indices.push(position * SIZE + line);
        } else {
            indices.push((SIZE - 1 - position) * SIZE + line);
        }
    }

    return indices;
}

function collapseLine(entries, indices) {
    let working = entries.map((entry) => ({
        value: entry.value,
        sources: [{ from: entry.from, value: entry.value }],
    }));
    let gained = 0;
    let merged = true;

    while (merged) {
        merged = false;
        const next = [];

        for (let position = 0; position < working.length; position += 1) {
            const current = working[position];
            const following = working[position + 1];

            if (following && current.value === following.value) {
                next.push({
                    value: current.value * 2,
                    sources: [...current.sources, ...following.sources],
                });
                gained += current.value * 2;
                position += 1;
                merged = true;
            } else {
                next.push(current);
            }
        }

        working = next;
    }

    while (working.length < SIZE) {
        working.push({ value: 0, sources: [] });
    }

    const line = working.map((entry) => entry.value);
    const moves = [];

    working.forEach((entry, position) => {
        if (entry.sources.length === 0) {
            return;
        }

        const to = indices[position];

        entry.sources.forEach((source, sourcePosition) => {
            moves.push({
                from: source.from,
                to,
                value: source.value,
                merged: entry.sources.length > 1 && sourcePosition === 0,
                removed: sourcePosition > 0,
            });
        });
    });

    return { line, moves, gained };
}

export function move(state, direction) {
    const directions = ["left", "right", "up", "down"];
    const idle = { state, boardAfterMove: state.board, gained: 0, changed: false, moves: [] };

    if (!directions.includes(direction)) {
        return idle;
    }

    const next = [...state.board];
    const moves = [];
    let gained = 0;

    for (let line = 0; line < SIZE; line += 1) {
        const indices = lineIndices(direction, line);
        const entries = indices
            .map((index) => ({ value: state.board[index], from: index }))
            .filter((entry) => entry.value !== 0);
        const collapsed = collapseLine(entries, indices);

        indices.forEach((index, position) => {
            next[index] = collapsed.line[position];
        });

        moves.push(...collapsed.moves);
        gained += collapsed.gained;
    }

    const changed = next.some((value, index) => value !== state.board[index]);

    if (!changed) {
        return idle;
    }

    const count = 1 + Math.floor(Math.random() * 2);

    return {
        state: {
            board: addRandomTiles(next, count),
            score: state.score + gained,
        },
        boardAfterMove: next,
        gained,
        changed: true,
        moves,
    };
}

export function hasMoves(state) {
    const { board } = state;

    if (board.includes(0)) {
        return true;
    }

    for (let row = 0; row < SIZE; row += 1) {
        for (let column = 0; column < SIZE; column += 1) {
            const index = row * SIZE + column;

            if (column + 1 < SIZE && board[index + 1] === board[index]) {
                return true;
            }

            if (row + 1 < SIZE && board[index + SIZE] === board[index]) {
                return true;
            }
        }
    }

    return false;
}
