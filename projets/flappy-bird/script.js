const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const bestEl = document.getElementById('bestScore');
const currentEl = document.getElementById('currentScore');

const img = new Image();
img.src = 'imageflappy.png';

const SPRITE = {
    sky:        { x: 0,   y: 0,   w: 432, h: 768 },
    birdX:      432,
    birdW:      34,
    birdH:      24,
    pipeBody:   { x: 516, y: 150, w: 66, h: 300 },
    pipeCapTop: { x: 510, y: 108, w: 78, h: 36 },
    pipeCapBot: { x: 432, y: 552, w: 78, h: 36 },
};

const W = canvas.width;
const H = canvas.height;
const GRAVITY = 0.5;
const SPEED = 6.2;
const JUMP = -11.5;
const BIRD_SIZE = [51, 36];
const BIRD_X = W / 10 * 4;
const PIPE_WIDTH = 78;
const PIPE_GAP = 270;
const PIPE_CAP_H = 36;
const PIPE_SPACING = 260;
const HITBOX_MARGIN = 6;

let state = 'ready';
let best = parseInt(document.body.dataset.best, 10) || 0;
let bird;
let pipes;
let score;
let frame = 0;
let deadAt = 0;

// Hauteur du haut du trou : chaque tuyau reste proche du précédent,
// pour que la partie soit toujours franchissable.
const PIPE_MIN_TOP = 60;
const PIPE_MAX_TOP = H - PIPE_GAP - 60;
const PIPE_MAX_STEP = 80;                   // écart vertical max entre deux tuyaux successifs
let lastPipeTop;

function nextPipeTop() {
    if (lastPipeTop === undefined) {
        // Premier tuyau : trou centré sur la position de départ de l'oiseau
        return H / 2 - PIPE_GAP / 2 + (Math.random() * 2 - 1) * 30;
    }
    const delta = (Math.random() * 2 - 1) * PIPE_MAX_STEP;
    return Math.min(PIPE_MAX_TOP, Math.max(PIPE_MIN_TOP, lastPipeTop + delta));
}

function reset() {
    bird = { y: H / 2 - BIRD_SIZE[1] / 2, vy: 0 };
    pipes = [];
    score = 0;
    lastPipeTop = undefined;
    updateScoreDisplay();
}

function updateScoreDisplay() {
    bestEl.textContent = 'Meilleur : ' + best;
    currentEl.textContent = 'Score : ' + score;
}

function onAction() {
    if (state === 'ready') {
        state = 'playing';
        bird.vy = JUMP;
    } else if (state === 'playing') {
        bird.vy = JUMP;
    } else if (state === 'over' && performance.now() - deadAt > 600) {
        reset();
        state = 'ready';
    }
}

function die() {
    state = 'over';
    deadAt = performance.now();
    if (score > best) {
        best = score;
    }
    updateScoreDisplay();
    saveScore(score);
}

function saveScore(value) {
    fetch('api/score.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: value }),
    })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then((data) => {
            best = data.best;
            updateScoreDisplay();
        })
        .catch(() => {});
}

function update() {
    frame++;

    bird.vy += GRAVITY;
    bird.y += bird.vy;

    if (bird.y < 0) {
        bird.y = 0;
        bird.vy = 0;
    }

    const last = pipes[pipes.length - 1];
    if (!last || last.x < W - PIPE_SPACING) {
        const top = nextPipeTop();
        pipes.push({ x: W, top, passed: false });
        lastPipeTop = top;
    }

    const birdLeft = BIRD_X - BIRD_SIZE[0] / 2 + HITBOX_MARGIN;
    const birdRight = birdLeft + BIRD_SIZE[0] - HITBOX_MARGIN * 2;
    const birdTop = bird.y + HITBOX_MARGIN;
    const birdBottom = bird.y + BIRD_SIZE[1] - HITBOX_MARGIN;

    for (const p of pipes) {
        p.x -= SPEED;

        if (!p.passed && p.x + PIPE_WIDTH < birdLeft) {
            p.passed = true;
            score++;
            updateScoreDisplay();
        }

        const hitX = birdRight > p.x && birdLeft < p.x + PIPE_WIDTH;
        const hitY = birdTop < p.top || birdBottom > p.top + PIPE_GAP;
        if (hitX && hitY) {
            die();
            return;
        }
    }

    pipes = pipes.filter((p) => p.x + PIPE_WIDTH > 0);

    if (bird.y + BIRD_SIZE[1] >= H) {
        bird.y = H - BIRD_SIZE[1];
        die();
    }
}

function idle() {
    frame++;
    bird.y = H / 2 - BIRD_SIZE[1] / 2 + Math.sin(frame / 8) * 8;
}

function drawPipe(p) {
    const { pipeBody, pipeCapTop, pipeCapBot } = SPRITE;
    const bottomY = p.top + PIPE_GAP;

    ctx.drawImage(img, pipeBody.x, pipeBody.y, pipeBody.w, pipeBody.h,
        p.x, 0, PIPE_WIDTH, p.top - PIPE_CAP_H);
    ctx.drawImage(img, pipeCapBot.x, pipeCapBot.y, pipeCapBot.w, pipeCapBot.h,
        p.x, p.top - PIPE_CAP_H, PIPE_WIDTH, PIPE_CAP_H);

    ctx.drawImage(img, pipeCapTop.x, pipeCapTop.y, pipeCapTop.w, pipeCapTop.h,
        p.x, bottomY, PIPE_WIDTH, PIPE_CAP_H);
    ctx.drawImage(img, pipeBody.x, pipeBody.y, pipeBody.w, pipeBody.h,
        p.x, bottomY + PIPE_CAP_H, PIPE_WIDTH, H - bottomY - PIPE_CAP_H);
}

function drawBird() {
    const row = Math.floor(frame / 5) % 3;
    const angle = state === 'over' ? 1.2 : Math.max(-0.5, Math.min(0.8, bird.vy * 0.05));

    ctx.save();
    ctx.translate(BIRD_X, bird.y + BIRD_SIZE[1] / 2);
    ctx.rotate(angle);
    ctx.drawImage(img, SPRITE.birdX, row * SPRITE.birdH, SPRITE.birdW, SPRITE.birdH,
        -BIRD_SIZE[0] / 2, -BIRD_SIZE[1] / 2, BIRD_SIZE[0], BIRD_SIZE[1]);
    ctx.restore();
}

function drawText(str, y, size = 28) {
    ctx.font = `bold ${size}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(4, size / 6);
    ctx.strokeStyle = '#543847';
    ctx.fillStyle = '#fff';
    ctx.strokeText(str, W / 2, y);
    ctx.fillText(str, W / 2, y);
}

function draw() {
    const s = SPRITE.sky;
    ctx.drawImage(img, s.x, s.y, s.w, s.h, 0, 0, W, H);

    pipes.forEach(drawPipe);
    drawBird();

    if (state === 'playing') {
        drawText(String(score), 60, 56);
    } else if (state === 'ready') {
        drawText('Cliquez ou appuyez sur Espace', H / 2 + 110, 22);
        drawText('pour jouer', H / 2 + 140, 22);
    } else if (state === 'over') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, W, H);
        drawText('Game over', H / 2 - 90, 44);
        drawText('Score : ' + score, H / 2 - 20, 30);
        drawText('Meilleur : ' + best, H / 2 + 20, 30);
        drawText('Cliquez pour rejouer', H / 2 + 90, 22);
    }
}

function loop() {
    if (state === 'playing') {
        update();
    } else if (state === 'ready') {
        idle();
    }
    draw();
    requestAnimationFrame(loop);
}

canvas.addEventListener('mousedown', onAction);
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    onAction();
}, { passive: false });
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        onAction();
    }
});

reset();
state = 'ready';
requestAnimationFrame(loop);
