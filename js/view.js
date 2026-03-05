// ============================================================
//  VIEW — All DOM manipulation and rendering
// ============================================================

const GameView = (() => {
    let toastTimer;

    // ---- Grid ----
    function buildGrid(wordLen, maxGuesses) {
        const grid = document.getElementById('grid');
        grid.innerHTML = '';

        const container = document.getElementById('grid-container');
        const availW = container.clientWidth - 16; // padding
        const availH = container.clientHeight - 8;

        // Compute gap from CSS (use current computed value)
        const gap = parseInt(getComputedStyle(grid).gap) || 4;

        // Calculate max tile size that fits both width and height
        const maxTileW = Math.floor((availW - (wordLen - 1) * gap) / wordLen);
        const maxTileH = Math.floor((availH - (maxGuesses - 1) * gap) / maxGuesses);
        const tileSize = Math.max(24, Math.min(62, maxTileW, maxTileH));

        grid.style.gridTemplateColumns = `repeat(${wordLen}, ${tileSize}px)`;
        grid.style.gridTemplateRows = `repeat(${maxGuesses}, ${tileSize}px)`;

        const fontSize = tileSize <= 30 ? '0.8rem' : tileSize <= 40 ? '1rem' : tileSize <= 50 ? '1.3rem' : '1.8rem';

        for (let r = 0; r < maxGuesses; r++) {
            for (let c = 0; c < wordLen; c++) {
                const tile = document.createElement('div');
                tile.className = 'tile';
                tile.id = `tile-${r}-${c}`;
                tile.style.fontSize = fontSize;
                grid.appendChild(tile);
            }
        }
    }

    function updateTileText(r, c, letter) {
        const tile = document.getElementById(`tile-${r}-${c}`);
        if (!tile) return;
        tile.textContent = letter;
        tile.classList.toggle('filled', !!letter);
    }

    function revealTile(row, col, state, instant) {
        const tile = document.getElementById(`tile-${row}-${col}`);
        if (!tile) return;

        if (!instant) {
            tile.style.animation = 'flipIn 0.4s ease';
            setTimeout(() => {
                tile.style.animation = '';
                tile.classList.add(state);
            }, 200);
        } else {
            tile.classList.add(state);
        }
    }

    function shakeTiles(row, wordLen) {
        for (let c = 0; c < wordLen; c++) {
            const tile = document.getElementById(`tile-${row}-${c}`);
            if (!tile) continue;
            tile.classList.remove('shake');
            void tile.offsetWidth;
            tile.classList.add('shake');
            setTimeout(() => tile.classList.remove('shake'), 500);
        }
    }

    // ---- Keyboard ----
    function buildKeyboard(keyboardRows, onKeyPress) {
        keyboardRows.forEach((row, i) => {
            const rowEl = document.getElementById(`row${i + 1}`);
            rowEl.innerHTML = '';
            row.forEach(k => {
                const btn = document.createElement('button');
                btn.className = 'key' + (k.length > 1 ? ' wide' : '');
                if (k === 'BACKSPACE') {
                    btn.innerHTML = '<i class="fa-solid fa-delete-left"></i>';
                } else {
                    btn.textContent = k;
                }
                btn.dataset.key = k;
                btn.addEventListener('mousedown', e => e.preventDefault());
                btn.addEventListener('click', () => onKeyPress(k));
                rowEl.appendChild(btn);
            });
        });
    }

    function updateKeyboard(letter, state) {
        const priority = { correct: 3, present: 2, absent: 1 };
        document.querySelectorAll('.key').forEach(btn => {
            if (btn.dataset.key === letter) {
                const cur = Object.keys(priority).find(s => btn.classList.contains(s));
                if (!cur || priority[state] > priority[cur]) {
                    btn.classList.remove('correct', 'present', 'absent');
                    btn.classList.add(state);
                }
            }
        });
    }

    // ---- Toast ----
    function showToast(msg, duration = 1800) {
        const t = document.getElementById('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), duration);
    }

    // ---- Modals ----
    function openModal(id) {
        document.getElementById(id).classList.add('open');
    }

    function closeModal(id) {
        document.getElementById(id).classList.remove('open');
    }

    // ---- Stats ----
    function renderStats(stats, answer, maxGuesses, todayString) {
        document.getElementById('s-played').textContent = stats.played;
        document.getElementById('s-win').textContent = stats.played ? Math.round(stats.wins / stats.played * 100) : 0;
        document.getElementById('s-streak').textContent = stats.streak;
        document.getElementById('s-max').textContent = stats.maxStreak;

        const bars = document.getElementById('dist-bars');
        bars.innerHTML = '';
        const maxVal = Math.max(1, ...stats.dist);
        const lastWon = stats.lastDate === todayString && stats.lastResult === 'win';

        for (let i = 1; i <= maxGuesses; i++) {
            const count = stats.dist[i] || 0;
            const pct = Math.max(8, Math.round((count / maxVal) * 100));
            const highlight = lastWon && stats.lastAnswer === answer && i === (maxGuesses - (stats.dist.slice(i + 1).reduce((a, b) => a + b, 0) > 0 ? 0 : 0));

            const row = document.createElement('div');
            row.className = 'dist-row';
            row.innerHTML = `
                <div class="dist-label">${i}</div>
                <div class="dist-bar-bg">
                    <div class="dist-bar ${highlight ? 'highlight' : ''}" style="width:${pct}%">${count}</div>
                </div>`;
            bars.appendChild(row);
        }
    }

    // ---- Result Section ----
    function showResultSection(answer, countdown) {
        const section = document.getElementById('result-section');
        section.classList.add('show');
        document.getElementById('result-word').textContent = answer;
        document.getElementById('next-word-label').textContent = countdown;
    }

    // ---- Word Meta ----
    function setWordMeta(text) {
        document.getElementById('word-meta').textContent = text;
    }

    // ---- Public API ----
    return {
        buildGrid,
        updateTileText,
        revealTile,
        shakeTiles,
        buildKeyboard,
        updateKeyboard,
        showToast,
        openModal,
        closeModal,
        renderStats,
        showResultSection,
        setWordMeta,
    };
})();

