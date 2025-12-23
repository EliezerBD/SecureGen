/* --- SISTEMA DE LLUVIA MATRIX (Optimizado con requestAnimationFrame) --- */
const bgCanvas = document.getElementById('matrix-bg');
const bgCtx = bgCanvas.getContext('2d');
let bgWidth, bgHeight, drops = [];
const matrixChars = "01XYZAOBK$#@%&*";
const fontSize = 14;
let lastTime = 0;
const interval = 40; // ms entre frames (aprox 25fps para el efecto Matrix)

function initMatrix() {
    bgWidth = window.innerWidth;
    bgHeight = window.innerHeight;
    bgCanvas.width = bgWidth;
    bgCanvas.height = bgHeight;
    const columns = Math.ceil(bgWidth / fontSize);
    if (drops.length !== columns) {
        drops = [];
        for (let i = 0; i < columns; i++) drops[i] = Math.random() * -100;
    }
}

function drawMatrix(timestamp) {
    if (timestamp - lastTime > interval) {
        bgCtx.fillStyle = "rgba(0, 0, 0, 0.05)";
        bgCtx.fillRect(0, 0, bgWidth, bgHeight);
        bgCtx.fillStyle = "#0f0";
        bgCtx.font = fontSize + "px 'Share Tech Mono'";
        for (let i = 0; i < drops.length; i++) {
            const text = matrixChars.charAt(Math.floor(Math.random() * matrixChars.length));
            bgCtx.fillText(text, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > bgHeight && Math.random() > 0.975) drops[i] = 0;
            drops[i]++;
        }
        lastTime = timestamp;
    }
    requestAnimationFrame(drawMatrix);
}

window.addEventListener('resize', initMatrix);
initMatrix();
requestAnimationFrame(drawMatrix);

/* --- GESTIÓN DE ENTROPÍA (Throttle para ahorro de CPU) --- */
let userEntropyPool = 0;
let entropyLevel = 0;
const entropyBar = document.getElementById('entropy-bar');
const entropyText = document.getElementById('entropy-text');
const mainContainer = document.getElementById('main-container');

function collectEntropy(x, y) {
    if (entropyLevel >= 100) return;
    userEntropyPool += (x * y) + Date.now();
    entropyLevel += 0.5;
    if (entropyLevel > 100) entropyLevel = 100;

    // Solo actualizar DOM si es necesario (cada 1% o al final)
    if (Math.floor(entropyLevel) % 1 === 0 || entropyLevel === 100) {
        updateEntropyVisuals();
    }
}

function updateEntropyVisuals() {
    entropyBar.style.width = entropyLevel + '%';
    if (entropyLevel >= 100) {
        entropyText.innerText = "CAOS MÁXIMO ALCANZADO";
        entropyBar.style.boxShadow = "0 0 20px #fff";
        entropyBar.style.background = "#fff";
        mainContainer.classList.add('charged');
    } else {
        entropyText.innerText = `RECOLECTANDO CAOS: ${Math.floor(entropyLevel)}%`;
    }
}

// Throttle event listener
let throttleTimer;
const throttle = (callback, time) => {
    if (throttleTimer) return;
    throttleTimer = true;
    setTimeout(() => {
        callback();
        throttleTimer = false;
    }, time);
};

document.addEventListener('mousemove', (e) => throttle(() => collectEntropy(e.clientX, e.clientY), 20));
document.addEventListener('touchmove', (e) => collectEntropy(e.touches[0].clientX, e.touches[0].clientY));

/* --- GENERADOR DE CONTRASEÑA --- */
const passCanvas = document.getElementById('passCanvas');
const pCtx = passCanvas.getContext('2d');
const slider = document.getElementById('lengthSlider');
const lengthDisplay = document.getElementById('lengthDisplay');
const strengthMeter = document.getElementById('strength-meter');

const baseCharSets = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    num: '0123456789',
    sym: '!@#$%^&*()_+-=[]{}|;:,.<>?'
};

const ambiguousChars = "Il1O0";
let currentPassword = "";
let isAnimating = false;
let animationReqId = null;

function regenerate() {
    if (isAnimating && animationReqId) {
        cancelAnimationFrame(animationReqId);
        isAnimating = false;
    }
    const newPass = generateTruePassword();
    if (newPass !== "ERROR_NO_CHARS") {
        currentPassword = newPass;
        drawPass(newPass, true);
    }
}

slider.addEventListener('input', (e) => {
    lengthDisplay.innerText = e.target.value;
    regenerate();
});

function getSecureRandomChar(pool) {
    const randomBuffer = new Uint32Array(1);
    window.crypto.getRandomValues(randomBuffer);
    const combinedEntropy = randomBuffer[0] ^ userEntropyPool;
    return pool[Math.abs(combinedEntropy) % pool.length];
}

function cleanPool(pool) {
    if (!document.getElementById('noAmbiguous').checked) return pool;
    let clean = "";
    for (let char of pool) {
        if (!ambiguousChars.includes(char)) clean += char;
    }
    return clean;
}

function calculateStrength(poolSize, length) {
    if (poolSize === 0) return 0;
    const bits = Math.floor(length * Math.log2(poolSize));
    let color = "#ef4444"; // Red
    let text = "DÉBIL";
    if (bits > 120) { color = "#c084fc"; text = "NIVEL DIOS"; }
    else if (bits > 80) { color = "#4ade80"; text = "MILITAR"; }
    else if (bits > 60) { color = "#facc15"; text = "FUERTE"; }
    else if (bits > 40) { color = "#fb923c"; text = "MODERADA"; }
    strengthMeter.innerText = `${bits} BITS [${text}]`;
    strengthMeter.style.color = color;
}

function generateTruePassword() {
    const activeSets = [];
    let fullPool = "";
    const sets = [
        { id: 'incUpper', set: baseCharSets.upper },
        { id: 'incLower', set: baseCharSets.lower },
        { id: 'incNum', set: baseCharSets.num },
        { id: 'incSym', set: baseCharSets.sym }
    ];
    sets.forEach(item => {
        if (document.getElementById(item.id).checked) {
            const clean = cleanPool(item.set);
            if (clean.length > 0) {
                activeSets.push(clean);
                fullPool += clean;
            }
        }
    });
    if (fullPool === "") return "ERROR_NO_CHARS";
    const len = parseInt(slider.value);
    calculateStrength(fullPool.length, len);
    let passArray = activeSets.map(set => getSecureRandomChar(set));
    while (passArray.length < len) passArray.push(getSecureRandomChar(fullPool));
    for (let i = passArray.length - 1; i > 0; i--) {
        const randomBuffer = new Uint32Array(1);
        window.crypto.getRandomValues(randomBuffer);
        const j = Math.abs(randomBuffer[0] ^ userEntropyPool) % (i + 1);
        [passArray[i], passArray[j]] = [passArray[j], passArray[i]];
    }
    return passArray.slice(0, len).join('');
}

function drawPass(text, isFinal = false) {
    pCtx.fillStyle = "#000500";
    pCtx.fillRect(0, 0, passCanvas.width, passCanvas.height);
    const fontSize = text.length > 30 ? 20 : 32;
    pCtx.font = `bold ${fontSize}px 'Share Tech Mono'`;
    pCtx.textBaseline = "middle";
    pCtx.textAlign = "center";
    const centerX = passCanvas.width / 2;
    const centerY = passCanvas.height / 2;
    if (isFinal) {
        pCtx.shadowColor = "#00ff00";
        pCtx.shadowBlur = 10;
        pCtx.fillStyle = "#ffffff";
    } else {
        pCtx.shadowBlur = 0;
        pCtx.fillStyle = "#006600";
    }
    pCtx.fillText(text, centerX, centerY);
    pCtx.fillStyle = "rgba(0, 255, 0, 0.03)";
    for (let i = 0; i < passCanvas.height; i += 4) pCtx.fillRect(0, i, passCanvas.width, 2);
}

function generateAndAnimate() {
    if (isAnimating && animationReqId) cancelAnimationFrame(animationReqId);
    isAnimating = true;
    const targetPass = generateTruePassword();
    if (targetPass === "ERROR_NO_CHARS") {
        drawPass("! SELECT OPTIONS !", true);
        isAnimating = false;
        return;
    }
    currentPassword = targetPass;
    const maxFrames = 30;
    let frames = 0;
    const loop = () => {
        let displayStr = "";
        const revealIndex = Math.floor((frames / maxFrames) * targetPass.length);
        for (let i = 0; i < targetPass.length; i++) {
            if (i < revealIndex) displayStr += targetPass[i];
            else {
                const tempPool = "01ABCDX*&#";
                displayStr += tempPool[Math.floor(Math.random() * tempPool.length)];
            }
        }
        drawPass(displayStr, false);
        if (frames < maxFrames) {
            frames++;
            animationReqId = requestAnimationFrame(loop);
        } else {
            isAnimating = false;
            drawPass(targetPass, true);
        }
    };
    loop();
}

passCanvas.addEventListener('click', () => {
    if (!currentPassword || isAnimating) return;
    navigator.clipboard.writeText(currentPassword).then(() => {
        pCtx.fillStyle = "#000";
        pCtx.fillRect(0, 0, passCanvas.width, passCanvas.height);
        pCtx.font = "20px 'Share Tech Mono'";
        pCtx.fillStyle = "#0f0";
        pCtx.textAlign = "center";
        pCtx.fillText(">> COPIADO <<", passCanvas.width / 2, passCanvas.height / 2);
        setTimeout(() => { drawPass(currentPassword, true); }, 800);
    });
});

document.addEventListener('DOMContentLoaded', () => {
    generateAndAnimate();
});
