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

        next[empty[Math.floor(Math.random() * empty.length)]] = 2;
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

function collapseLine(line) {
    let working = line.filter((value) => value !== 0);
    let gained = 0;
    let merged = true;

    while (merged) {
        merged = false;
        const next = [];

        for (let position = 0; position < working.length; position += 1) {
            if (working[position] === working[position + 1]) {
                const value = working[position] * 2;
                next.push(value);
                gained += value;
                position += 1;
                merged = true;
            } else {
                next.push(working[position]);
            }
        }

        working = next;
    }

    while (working.length < SIZE) {
        working.push(0);
    }

    return { line: working, gained };
}

export function move(state, direction) {
    const directions = ["left", "right", "up", "down"];
    const idle = { state, boardAfterMove: state.board, gained: 0, changed: false };

    if (!directions.includes(direction)) {
        return idle;
    }

    const next = [...state.board];
    let gained = 0;

    for (let line = 0; line < SIZE; line += 1) {
        const indices = lineIndices(direction, line);
        const collapsed = collapseLine(indices.map((index) => state.board[index]));

        indices.forEach((index, position) => {
            next[index] = collapsed.line[position];
        });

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
