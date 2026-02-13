const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverScreen = document.getElementById('game-over');
const finalScoreElement = document.getElementById('final-score');

canvas.width = 800;
canvas.height = 600;

let score = 0;
let gameActive = true;
let asteroids = [];
let bullets = [];
let particles = [];
let screenShake = 0;
const keys = {};

window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

class Player {
    constructor() {
        this.x = canvas.width / 2;
        this.y = canvas.height / 2;
        this.r = 18;
        this.angle = 0;
        this.vel = { x: 0, y: 0 };
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle - Math.PI / 2);

        // --- GRADIENT BORDER ---
        // Create a gradient from the back of the ship to the front
        let shipGrad = ctx.createLinearGradient(0, -15, 0, 25);
        shipGrad.addColorStop(0, '#ff0000');   // Red
        shipGrad.addColorStop(0.3, '#ffff00'); // Yellow
        shipGrad.addColorStop(0.6, '#00ff00'); // Green
        shipGrad.addColorStop(1, '#bf00ff');   // Violet

        ctx.strokeStyle = shipGrad;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 25;
        ctx.shadowColor = '#fff'; // White glow to make colors pop

        ctx.beginPath();
        ctx.moveTo(0, 25);      // Nose
        ctx.lineTo(18, -12);    // Right Wing
        ctx.lineTo(0, -5);      // Tail
        ctx.lineTo(-18, -12);   // Left Wing
        ctx.closePath();
        ctx.stroke();

        // White core highlight
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Thruster
        if (keys['ArrowUp']) {
            ctx.shadowColor = '#00f2ff';
            ctx.strokeStyle = '#00f2ff';
            ctx.beginPath();
            ctx.moveTo(-6, -8);
            ctx.lineTo(0, -25 - Math.random() * 15);
            ctx.lineTo(6, -8);
            ctx.stroke();
        }
        ctx.restore();
    }

    update() {
        if (keys['ArrowLeft']) this.angle -= 0.08;
        if (keys['ArrowRight']) this.angle += 0.08;
        if (keys['ArrowUp']) {
            this.vel.x += Math.cos(this.angle) * 0.2;
            this.vel.y += Math.sin(this.angle) * 0.2;
        }
        this.x += this.vel.x;
        this.y += this.vel.y;
        this.vel.x *= 0.98;
        this.vel.y *= 0.98;

        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;
        if (this.y < 0) this.y = canvas.height;
        if (this.y > canvas.height) this.y = 0;
    }
}

class Asteroid {
    constructor(x, y, r) {
        this.x = x || Math.random() * canvas.width;
        this.y = y || Math.random() * canvas.height;
        this.r = r || 40;
        this.vel = { x: (Math.random() - 0.5) * 3, y: (Math.random() - 0.5) * 3 };
        
        // Brighter neon colors
        const neonColors = ['#00ff00', '#ff00ff', '#00ffff', '#ffff00'];
        this.color = neonColors[Math.floor(Math.random() * neonColors.length)];

        this.vertCount = 10;
        this.offsets = [];
        for (let i = 0; i < this.vertCount; i++) {
            this.offsets.push(0.8 + Math.random() * 0.4);
        }
    }

    draw() {
        ctx.save();
        // --- EXTRA BRIGHT BORDER ---
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 5;
        ctx.shadowBlur = 30; // Max glow
        ctx.shadowColor = this.color;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)'; // Dark solid center

        ctx.beginPath();
        for (let i = 0; i < this.vertCount; i++) {
            let angle = (i / this.vertCount) * Math.PI * 2;
            let dist = this.r * this.offsets[i];
            let tx = this.x + Math.cos(angle) * dist;
            let ty = this.y + Math.sin(angle) * dist;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Inner bright ring
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        ctx.restore();
    }

    update() {
        this.x += this.vel.x;
        this.y += this.vel.y;
        if (this.x < -50) this.x = canvas.width + 50;
        if (this.x > canvas.width + 50) this.x = -50;
        if (this.y < -50) this.y = canvas.height + 50;
        if (this.y > canvas.height + 50) this.y = -50;
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x; this.y = y;
        this.color = color;
        this.v = { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10 };
        this.alpha = 1;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, 4, 4);
        ctx.restore();
    }
    update() {
        this.x += this.v.x; this.y += this.v.y;
        this.alpha -= 0.02;
    }
}

const ship = new Player();

window.addEventListener('keydown', e => {
    if (e.code === 'Space' && gameActive) {
        // Neon Rainbow Bullets
        bullets.push({
            x: ship.x, y: ship.y,
            v: { x: Math.cos(ship.angle) * 10, y: Math.sin(ship.angle) * 10 },
            color: `hsl(${Math.random() * 360}, 100%, 50%)`,
            life: 50
        });
    }
});

function animate() {
    if (!gameActive) return;
    requestAnimationFrame(animate);

    // Screen Shake Effect
    ctx.save();
    if (screenShake > 0) {
        ctx.translate(Math.random() * screenShake - screenShake/2, Math.random() * screenShake - screenShake/2);
        screenShake *= 0.9;
    }

    ctx.clearRect(-50, -50, canvas.width + 100, canvas.height + 100);

    // Spawn logic
    if (asteroids.length < 6) asteroids.push(new Asteroid());

    ship.update();
    ship.draw();

    bullets.forEach((b, bi) => {
        b.x += b.v.x; b.y += b.v.y; b.life--;
        ctx.save();
        ctx.shadowBlur = 20; ctx.shadowColor = b.color;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (b.life <= 0) bullets.splice(bi, 1);
    });

    particles.forEach((p, pi) => {
        p.update(); p.draw();
        if (p.alpha <= 0) particles.splice(pi, 1);
    });

    asteroids.forEach((ast, ai) => {
        ast.update();
        ast.draw();

        if (Math.hypot(ship.x - ast.x, ship.y - ast.y) < ast.r + 10) {
            gameActive = false;
            gameOverScreen.classList.remove('hidden');
            finalScoreElement.innerText = "SCORE: " + score;
        }

        bullets.forEach((b, bi) => {
            if (Math.hypot(b.x - ast.x, b.y - ast.y) < ast.r) {
                screenShake = 12;
                for (let i = 0; i < 25; i++) particles.push(new Particle(ast.x, ast.y, '#bf00ff'));
                score += 100;
                scoreElement.innerText = "SCORE: " + score.toString().padStart(4, '0');
                asteroids.splice(ai, 1);
                bullets.splice(bi, 1);
            }
        });
    });
    ctx.restore();
}

animate();