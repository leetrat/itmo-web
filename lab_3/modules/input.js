const SWIPE_MIN_DISTANCE = 30;

const keyDirections = {
    ArrowUp: "up",
    ArrowRight: "right",
    ArrowDown: "down",
    ArrowLeft: "left",
};

function setupKeyboard(onMove) {
    const hasOpenDialog = () => Boolean(document.querySelector("dialog[open]"));

    window.addEventListener("keydown", (event) => {
        const direction = keyDirections[event.key];

        if (!direction || hasOpenDialog()) return;

        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

        event.preventDefault();
        onMove(direction);
    });
}

function setupButtons(onMove) {
    document.querySelectorAll(".mobile-controls button").forEach((button) => {
        button.addEventListener("click", () => onMove(button.dataset.direction));
    });
}

function setupSwipes(onMove) {
    const board = document.getElementById("board");

    if (!board) return;

    const getSwipeDirection = (deltaX, deltaY) => {
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_MIN_DISTANCE) return null;

        if (Math.abs(deltaX) > Math.abs(deltaY)) return deltaX > 0 ? "right" : "left";

        return deltaY > 0 ? "down" : "up";
    };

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
            if (!touchStart) return;

            const touch = event.changedTouches[0];
            const direction = getSwipeDirection(
                touch.clientX - touchStart.x,
                touch.clientY - touchStart.y
            );
            touchStart = null;

            if (direction) onMove(direction);
        },
        { passive: true }
    );
}

function setupResize(onResize) {
    window.addEventListener("resize", onResize);
}

export function setupInput({ onMove, onResize }) {
    setupKeyboard(onMove);
    setupButtons(onMove);
    setupSwipes(onMove);
    setupResize(onResize);
}
