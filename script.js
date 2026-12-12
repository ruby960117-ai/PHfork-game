if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

let audioCtx = null;

function unlockAudioContext() {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) {
            audioCtx = new AudioContextClass();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
    } catch (e) {}
}

function playSound(src, loop = false) {
    if (!src) return null;
    unlockAudioContext();
    try {
        const sound = new Audio(src);
        sound.loop = loop;
        const p = sound.play();
        if (p && typeof p.catch === 'function') {
            p.catch(() => {});
        }
        return sound;
    } catch (e) {
        return null;
    }
}

let bgmGameInstance = null;
let bgmThiefInstance = null;

let count = 0;
const maxForks = 10;
const counterDisplay = document.getElementById('counter');
const submitBtn = document.getElementById('submit-btn');
const bgImage = document.getElementById('bg-image');
const hintBtn = document.getElementById('hint-btn');

const introScreen = document.getElementById('intro-screen');
const introVideo = document.getElementById('intro-video');
const chatScreen = document.getElementById('chat-screen');
const forkGuideOverlay = document.getElementById('fork-guide-overlay');
let forkGuideStarted = false;

const chatImages = [
    'image/IMG_3052.PNG',
    'image/IMG_3053.PNG',
    'image/IMG_3054.PNG',
    'image/IMG_3068.PNG',
    'image/IMG_3069.PNG'
];

// 0 ~ chatImages.length-1: 彈出對話訊息
// chatImages.length: 顯示「請完成最後的工作……」提示
// chatImages.length + 1: 變全白畫面、播放出單音效並讓單子滑落
// chatImages.length + 2: 單子退場並進入主遊戲
let chatStep = 0;
let isAnimating = false;

const printCanvas = document.getElementById('print-canvas');
const ctx = printCanvas ? printCanvas.getContext('2d') : null;
const photoUploadInput = document.getElementById('photo-upload-input');
const finalPrintImg = document.getElementById('final-print-img');
const uploadPanel = document.getElementById('upload-panel');
const restartBtn = document.getElementById('restart-btn');

function setContinueHint(visible) {
    const continueHint = document.getElementById('continue-hint');
    if (!continueHint) return;
    if (visible) {
        continueHint.style.display = 'block';
        requestAnimationFrame(() => {
            continueHint.classList.add('show');
        });
    } else {
        continueHint.classList.remove('show');
        continueHint.style.display = 'none';
    }
}

// ======== 「請找到這些叉子」提示畫面控制 ========
function showForkGuide() {
    if (!forkGuideOverlay || forkGuideStarted) return;
    forkGuideOverlay.style.display = 'flex';
    requestAnimationFrame(() => {
        forkGuideOverlay.classList.remove('is-hidden');
    });
}

function startForkGame() {
    document.body.classList.add('game-active');
    if (!bgmGameInstance) {
        bgmGameInstance = playSound('image/game.mp3', true);
    }

    const timerEl = document.getElementById('tensionTimer');
    if (timerEl) timerEl.style.display = 'block';
    if (counterDisplay) counterDisplay.style.display = 'block';
    if (hintBtn) hintBtn.style.display = 'block';

    startGameTimer();
}

if (forkGuideOverlay) {
    forkGuideOverlay.addEventListener('click', () => {
        unlockAudioContext();
        if (forkGuideStarted) return;
        forkGuideStarted = true;

        forkGuideOverlay.classList.add('is-hidden');
        setTimeout(() => {
            forkGuideOverlay.style.display = 'none';
            startForkGame();
        }, 350);
    });
}

// ======== 對話 -> 提示字 -> 全白畫面＋出單音效＋單子滑落 -> 進遊戲 ========
function showNextMessage() {
    unlockAudioContext();
    const hint = document.getElementById('chat-hint');
    const receipt = document.getElementById('receipt-img');

    if (chatStep < chatImages.length) {
        playSound('image/sound1.mp3', false);

        const img = document.createElement('img');
        img.src = chatImages[chatStep];
        img.className = 'chat-msg';

        // 第 2 張 (chatStep === 1) 與第 5 張 (chatStep === 4) 往右移一點，同時保留原本往上移的 -8%
        if (chatStep === 1 || chatStep === 4) {
            img.style.transform = 'translate(10%, -8%)';
        }

        if (chatScreen) chatScreen.appendChild(img);

        requestAnimationFrame(() => {
            img.style.opacity = '1';
        });

        setContinueHint(true);
        chatStep++;
        return;
    }

    if (chatStep === chatImages.length) {
        setContinueHint(false);
        if (hint) {
            hint.style.display = 'block';
            requestAnimationFrame(() => {
                hint.classList.add('show');
            });
        }
        chatStep++;
        return;
    }

    if (chatStep === chatImages.length + 1) {
        if (hint) {
            hint.classList.remove('show');
            hint.style.display = 'none';
        }

        if (chatScreen) {
            chatScreen.querySelectorAll('.chat-msg').forEach(el => el.remove());
            chatScreen.style.backgroundColor = '#ffffff';
        }

        playSound('image/receipt.mp3', false);

        if (receipt) {
            receipt.style.display = 'block';
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    receipt.classList.add('slide-down');
                });
            });
        }

        setContinueHint(true);
        chatStep++;
        return;
    }

    setContinueHint(false);

    if (receipt) {
        receipt.classList.add('fade-out');
        setTimeout(() => {
            receipt.style.display = 'none';
        }, 450);
    }

    document.body.classList.add('game-active');
    if (chatScreen) chatScreen.style.pointerEvents = 'none';

    window.scrollTo({
        top: window.innerHeight,
        behavior: 'smooth'
    });

    setTimeout(() => {
        showForkGuide();
    }, 450);
}

// ======== 點擊開場影片 ========
if (introScreen) {
    introScreen.onclick = function () {
        unlockAudioContext();
        if (isAnimating) return;
        isAnimating = true;

        if (introVideo) {
            introVideo.muted = false;
            introVideo.play().catch(() => {});
        }

        window.scrollTo(0, 0);
        introScreen.style.opacity = '0';

        setTimeout(() => {
            introScreen.style.display = 'none';
            if (introVideo) introVideo.pause();

            showNextMessage();
            isAnimating = false;
        }, 450);
    };
}

// ======== 點擊對話畫面 ========
if (chatScreen) {
    chatScreen.onclick = function () {
        showNextMessage();
    };
}

window.onload = function () {
    if (introVideo) {
        introVideo.muted = true;
        introVideo.play().catch(() => {});
    }

    document.body.classList.remove('game-active');
    window.scrollTo(0, 0);
    setTimeout(() => {
        window.scrollTo(0, 0);
    }, 50);

    let totalHeight = bgImage ? bgImage.clientHeight : 2800;
    if (!totalHeight || totalHeight < 1000) {
        totalHeight = 2800;
    }
    scatterForks(totalHeight);
};

function scatterForks(totalHeight) {
    const forks = document.querySelectorAll('.fork');
    const forkSize = Math.min(110, Math.max(68, Math.round(window.innerWidth * 0.18)));
    const maxLeft = Math.max(16, window.innerWidth - forkSize - 16);
    const startY = Math.floor(totalHeight * 0.12);
    const endY = Math.floor(totalHeight * 0.86);
    const usableHeight = Math.max(200, endY - startY);

    forks.forEach(fork => {
        const randomX = Math.floor(Math.random() * maxLeft);
        const randomY = Math.floor(Math.random() * usableHeight) + startY;

        fork.style.left = randomX + 'px';
        fork.style.top = randomY + 'px';

        fork.onclick = function () {
            if (!forkGuideStarted) return;
            if (this.classList.contains('clicked')) return;

            playSound('image/fork.mp3', false);

            this.classList.add('clicked');
            this.classList.remove('hint-highlight');
            this.classList.remove('spin-flash-effect');
            void this.offsetWidth;
            this.classList.add('spin-flash-effect');

            count++;
            if (counterDisplay) {
                counterDisplay.innerText = `找到的叉子數量：${count} / ${maxForks}`;
            }

            if (count === maxForks) {
                if (hintBtn) hintBtn.style.display = 'none';
                const timerEl = document.getElementById('tensionTimer');
                if (timerEl) timerEl.style.display = 'none';
                stopGameTimer();
            }

            setTimeout(() => {
                if (count === maxForks) {
                    if (submitBtn) {
                        submitBtn.style.display = 'block';
                    }
                    window.scrollTo({
                        top: Math.max(document.body.scrollHeight, document.documentElement.scrollHeight),
                        behavior: 'smooth'
                    });
                }
            }, 600);
        };
    });
}

if (hintBtn) {
    hintBtn.onclick = function () {
        unlockAudioContext();
        const remainingForks = Array.from(document.querySelectorAll('.fork'))
            .filter(f => !f.classList.contains('clicked'));

        if (remainingForks.length === 0) return;

        const unhighlighted = remainingForks.filter(f => !f.classList.contains('hint-highlight'));
        const pool = unhighlighted.length > 0 ? unhighlighted : remainingForks;
        const targetFork = pool[Math.floor(Math.random() * pool.length)];

        targetFork.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetFork.classList.add('hint-highlight');
    };
}

function typeWriter(element, text, speed, callback) {
    if (!element) {
        if (callback) callback();
        return;
    }
    let i = 0;
    element.innerHTML = "";
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
        } else if (callback) {
            callback();
        }
    }
    type();
}

if (submitBtn) {
    submitBtn.onclick = function () {
        unlockAudioContext();
        const blackScreen = document.getElementById('black-screen');
        const thief = document.getElementById('thief-character');
        const text1 = document.getElementById('typewriter-text1');
        const text2 = document.getElementById('typewriter-text2');

        submitBtn.style.display = 'none';
        if (blackScreen) blackScreen.style.display = 'flex';

        if (bgmGameInstance) {
            bgmGameInstance.pause();
            bgmGameInstance.currentTime = 0;
            bgmGameInstance = null;
        }
        if (!bgmThiefInstance) {
            bgmThiefInstance = playSound('image/thief.mp3', true);
        }

        setTimeout(() => {
            if (thief) thief.style.opacity = '1';
        }, 600);

        setTimeout(() => {
            typeWriter(text1, "", 150, () => {
                if (text1) text1.classList.add('done');
                setTimeout(() => {
                    if (thief) thief.classList.add('run-away');
                    setTimeout(() => {
                        if (text1) text1.style.display = 'none';
                        setTimeout(() => {
                            if (text2) text2.style.visibility = 'visible';

                            const msg = "原以為可以順利下班，\n實際上你遇到了偷走叉子的客人，\n他在你沒注意到的時候，帶著叉子離開餐廳了。\n\n少了一隻叉子，\n老闆發現之後非常生氣，\n嚴厲責罵了你，並且讓你以賠償損失為由扣了薪水。";

                            typeWriter(text2, msg, 100, () => {
                                if (text2) text2.classList.add('done');
                                setTimeout(() => {
                                    if (blackScreen) blackScreen.style.display = 'none';
                                    const hardwareSection = document.getElementById('hardware-section');
                                    if (hardwareSection) hardwareSection.style.display = 'block';
                                }, 1200);
                            });
                        }, 300);
                    }, 1000);
                }, 500);
            });
        }, 1800);
    };
}

// ======== 上傳照片後生成長條收據並從最上方慢慢滑落 ========
if (photoUploadInput) {
    photoUploadInput.addEventListener('change', (e) => {
        unlockAudioContext();
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const uploadedImg = new Image();
            uploadedImg.onload = () => {
                renderLongReceiptAndSlideDown(uploadedImg);
            };
            uploadedImg.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function renderLongReceiptAndSlideDown(userImg) {
    if (!printCanvas || !ctx || !finalPrintImg) return;

    const itemBg = document.getElementById('print-item-bg');

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeString = `${year}/${month}/${day} ${hours}:${minutes}`;

    let cupWidth = 280;
    let cupHeight = 550;
    if (itemBg && itemBg.naturalWidth > 0) {
        const aspectRatio = itemBg.naturalHeight / itemBg.naturalWidth;
        cupHeight = Math.round(cupWidth * aspectRatio);
    }

    function drawReceiptContent(isDryRun) {
        let currentY = 60;

        ctx.fillStyle = 'black';
        ctx.textAlign = 'center';
        ctx.font = 'bold 18px monospace';
        ctx.fillText("*******************************", 192, currentY);
        currentY += 32;

        ctx.font = 'bold 28px sans-serif';
        ctx.fillText("交 易 明 細", 192, currentY);
        currentY += 50;

        ctx.font = 'bold 18px monospace';
        ctx.fillText("*******************************", 192, currentY);
        currentY += 55;

        ctx.textAlign = 'left';
        ctx.font = '16px sans-serif';
        ctx.fillText("餐廳0284 台北市大安區和平東路二段", 18, currentY);
        currentY += 28;
        ctx.fillText("餐廳電話: 02-4040-8240", 18, currentY);
        currentY += 28;
        ctx.fillText("機284001", 18, currentY);
        currentY += 28;
        ctx.fillText("序882700 -38", 18, currentY);
        currentY += 28;
        ctx.fillText("----------------------------------------", 18, currentY);
        currentY += 26;
        ctx.fillText(`${timeString} 0126`, 18, currentY);
        currentY += 32;

        ctx.fillText("----------------------------------------", 18, currentY);
        currentY += 28;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText("品名          數量  單價  金額", 18, currentY);
        currentY += 34;

        ctx.font = '16px sans-serif';
        ctx.fillText("時薪", 18, currentY);
        currentY += 26;
        ctx.fillText("                2   196  392 TX", 18, currentY);
        currentY += 30;

        ctx.fillText("叉子", 18, currentY);
        currentY += 26;
        ctx.fillText("                -1   -50  -50 TX", 18, currentY);
        currentY += 42;

        const cupTopY = currentY;
        const faceWidth = 220;
        const faceX = 192 - (faceWidth / 2);
        const faceY = cupTopY + 95;
        const faceHeight = Math.max(180, cupHeight - 105);

        if (!isDryRun && userImg && userImg.naturalWidth > 0) {
            ctx.save();
            ctx.filter = 'contrast(240%) brightness(102%) grayscale(100%)';

            const imgRatio = userImg.naturalWidth / userImg.naturalHeight;
            const targetRatio = faceWidth / faceHeight;
            let sx = 0, sy = 0, sWidth = userImg.naturalWidth, sHeight = userImg.naturalHeight;

            if (imgRatio > targetRatio) {
                sWidth = userImg.naturalHeight * targetRatio;
                sx = (userImg.naturalWidth - sWidth) / 2;
            } else {
                sHeight = userImg.naturalWidth / targetRatio;
                sy = (userImg.naturalHeight - sHeight) / 2;
            }

            ctx.drawImage(userImg, sx, sy, sWidth, sHeight, faceX, faceY, faceWidth, faceHeight);
            ctx.restore();

            // 照片上方（從頂部往下覆蓋更多白色漸層）
            const topFadeHeight = Math.min(340, faceHeight * 0.98);
            const topGradient = ctx.createLinearGradient(0, faceY, 0, faceY + topFadeHeight);
            topGradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            topGradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.94)');
            topGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = topGradient;
            ctx.fillRect(faceX, faceY, faceWidth, topFadeHeight);

            // 照片下方白色漸層
            const bottomFadeHeight = Math.min(280, faceHeight * 0.9);
            const bottomFadeStart = faceY + faceHeight - bottomFadeHeight;
            const bottomGradient = ctx.createLinearGradient(0, bottomFadeStart, 0, faceY + faceHeight);
            bottomGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
            bottomGradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.88)');
            bottomGradient.addColorStop(1, 'rgba(255, 255, 255, 1)');
            ctx.fillStyle = bottomGradient;
            ctx.fillRect(faceX, bottomFadeStart, faceWidth, bottomFadeHeight);

            if (itemBg && itemBg.complete && itemBg.naturalWidth > 0) {
                const cupX = Math.round((printCanvas.width - cupWidth) / 2);
                ctx.drawImage(itemBg, cupX, cupTopY, cupWidth, cupHeight);
            }
        }

        currentY = cupTopY + cupHeight + 45;

        ctx.fillStyle = 'black';
        ctx.textAlign = 'left';
        ctx.font = '16px sans-serif';
        ctx.fillText("----------------------------------------", 18, currentY);
        currentY += 40;

        ctx.fillText("共 2 項  內用:", 18, currentY);
        ctx.textAlign = 'right';
        ctx.fillText("342", 362, currentY);
        currentY += 35;

        ctx.textAlign = 'left';
        ctx.fillText("         總計:", 18, currentY);
        ctx.textAlign = 'right';
        ctx.fillText("342", 362, currentY);
        currentY += 35;

        ctx.textAlign = 'left';
        ctx.fillText("發票金額", 18, currentY);
        ctx.textAlign = 'right';
        ctx.fillText("342", 362, currentY);
        currentY += 38;

        ctx.textAlign = 'left';
        ctx.fillText("信用卡卡號: ************0081", 18, currentY);
        currentY += 80;

        ctx.font = 'bold 16px sans-serif';
        ctx.fillText("備註：", 18, currentY);
        currentY += 40;

        ctx.font = '14px sans-serif';
        ctx.fillText("1. 商品退貨，請持本聯辦理。", 18, currentY);
        currentY += 30;
        ctx.fillText("2. 請妥善保管您的消費明細聯，瑕疵商品退貨或", 18, currentY);
        currentY += 30;
        ctx.fillText("   更換，請憑交易明細，並於七日之內辦理。", 18, currentY);
        currentY += 80;

        ctx.textAlign = 'center';
        if (!isDryRun) {
            ctx.save();
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.strokeRect(50, currentY - 28, 284, 42);
            ctx.restore();
        }
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText("歡 迎 您 再 度 光 臨", 192, currentY);
        currentY += 80;

        return currentY;
    }

    printCanvas.width = 384;
    printCanvas.height = drawReceiptContent(true);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, printCanvas.width, printCanvas.height);
    ctx.restore();

    drawReceiptContent(false);

    if (uploadPanel) {
        uploadPanel.style.display = 'none';
    }

    // 停止結局 BGM，避免蓋掉出單音效
    if (bgmThiefInstance) {
        try {
            bgmThiefInstance.pause();
            bgmThiefInstance.currentTime = 0;
        } catch (e) {}
        bgmThiefInstance = null;
    }

    finalPrintImg.onload = () => {
        playSound('image/receipt.mp3', false);
    };
    finalPrintImg.src = printCanvas.toDataURL('image/png');
    finalPrintImg.style.display = 'block';
    finalPrintImg.classList.remove('slide-in');

    // 播放跟前面收據一樣的出單音效
    playSound('image/receipt.mp3', false);

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            finalPrintImg.classList.add('slide-in');
        });
    });

    if (restartBtn) {
        setTimeout(() => {
            restartBtn.style.display = 'inline-block';
        }, 6500);
    }
}

if (restartBtn) {
    restartBtn.addEventListener('click', () => {
        location.reload();
    });
}

// ==========================================
// 💡 壓迫感計時器與震動系統底層邏輯
// ==========================================
let gameStartTime = 0;
let isGameRunning = false;
const SHAKE_START_TIME = 20000;
const MAX_SHAKE = 6;

function startGameTimer() {
    gameStartTime = Date.now();
    isGameRunning = true;
    updateGameLoop();
}

function stopGameTimer() {
    isGameRunning = false;
    const gameArea = document.getElementById('game-area');
    if (gameArea) {
        gameArea.style.transform = 'translate(0px, 0px)';
    }
}

function updateGameLoop() {
    if (!isGameRunning) return;

    const elapsedTime = Date.now() - gameStartTime;

    const minutes = Math.floor(elapsedTime / 60000);
    const seconds = Math.floor((elapsedTime % 60000) / 1000);
    const milliseconds = Math.floor((elapsedTime % 1000) / 10);

    const formattedTime =
        String(minutes).padStart(2, '0') + ":" +
        String(seconds).padStart(2, '0') + ":" +
        String(milliseconds).padStart(2, '0');

    const timerEl = document.getElementById('tensionTimer');
    if (timerEl) {
        timerEl.innerText = formattedTime;
    }

    let shakeIntensity = 0;
    if (elapsedTime > SHAKE_START_TIME) {
        shakeIntensity = (elapsedTime - SHAKE_START_TIME) / 1000;
        if (shakeIntensity > MAX_SHAKE) {
            shakeIntensity = MAX_SHAKE;
        }
    }

    const gameArea = document.getElementById('game-area');
    if (gameArea) {
        if (shakeIntensity > 0) {
            const randomX = (Math.random() - 0.5) * 2 * shakeIntensity;
            const randomY = (Math.random() - 0.5) * 2 * shakeIntensity;
            gameArea.style.transform = `translate(${randomX}px, ${randomY}px)`;
        } else {
            gameArea.style.transform = 'translate(0px, 0px)';
        }
    }

    requestAnimationFrame(updateGameLoop);
}

// ======== 原本滑鼠／觸控純拖尾線特效（無星星） ========
(function initCursorTrailLine() {
    const trailCanvas = document.getElementById('star-trail-canvas');
    if (!trailCanvas) return;
    const tCtx = trailCanvas.getContext('2d');
    if (!tCtx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeTrailCanvas() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        trailCanvas.width = Math.floor(width * dpr);
        trailCanvas.height = Math.floor(height * dpr);
        trailCanvas.style.width = width + 'px';
        trailCanvas.style.height = height + 'px';
        tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeTrailCanvas();
    window.addEventListener('resize', resizeTrailCanvas);

    const points = [];
    const maxAge = 260;

    function addPoint(x, y) {
        points.push({
            x,
            y,
            time: performance.now()
        });
    }

    window.addEventListener('pointermove', (e) => {
        addPoint(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
        addPoint(e.clientX, e.clientY);
    }, { passive: true });

    function renderLineTrail(now) {
        tCtx.clearRect(0, 0, width, height);

        while (points.length > 0 && now - points[0].time > maxAge) {
            points.shift();
        }

        if (points.length > 1) {
            tCtx.save();
            tCtx.lineCap = 'round';
            tCtx.lineJoin = 'round';

            for (let i = 1; i < points.length; i++) {
                const prev = points[i - 1];
                const curr = points[i];
                const age = now - curr.time;
                const lifeRatio = Math.max(0, 1 - age / maxAge);

                tCtx.beginPath();
                tCtx.moveTo(prev.x, prev.y);
                tCtx.lineTo(curr.x, curr.y);

                tCtx.lineWidth = Math.max(1, lifeRatio * 8);
                tCtx.strokeStyle = `rgba(255, 224, 102, ${lifeRatio * 0.85})`;
                tCtx.stroke();
            }

            tCtx.restore();
        }

        requestAnimationFrame(renderLineTrail);
    }

    requestAnimationFrame(renderLineTrail);
})();
