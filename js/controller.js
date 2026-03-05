// ============================================================
//  CONTROLLER — Coordinates Model and View, handles input
// ============================================================

const GameController = (() => {

    function init() {
        GameModel.initState();

        GameView.setWordMeta(`WORD #${GameModel.todayIndex + 1} OF ${GameModel.WORD_LIST.length}`);
        GameView.buildGrid(GameModel.wordLen, GameModel.MAX_GUESSES);
        GameView.buildKeyboard(GameModel.KEYBOARD_ROWS, handleKey);

        bindEvents();

        // Check if already played today
        const stats = GameModel.loadStats();
        if (stats.lastDate === GameModel.getTodayString() && stats.lastResult !== null) {
            restoreCompletedGame(stats);
            return;
        }

        // Check saved progress
        const saved = GameModel.loadProgress();
        if (saved && saved.date === GameModel.getTodayString() && saved.guesses) {
            saved.guesses.forEach(word => replayGuess(word));
        }
    }

    function bindEvents() {
        // Physical keyboard
        document.addEventListener('keydown', e => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === 'Enter') handleKey('ENTER');
            else if (e.key === 'Backspace') handleKey('⌫');
            else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
        });

        // Modal overlays — close on background click
        document.querySelectorAll('.modal-overlay').forEach(m => {
            m.addEventListener('click', e => {
                if (e.target === m) m.classList.remove('open');
            });
        });

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                const overlay = btn.closest('.modal-overlay');
                if (overlay) overlay.classList.remove('open');
            });
        });

        // Header buttons
        document.getElementById('stats-btn').addEventListener('click', () => {
            openStatsModal();
        });
        document.getElementById('help-btn').addEventListener('click', () => {
            GameView.openModal('help-modal');
        });

        // Share button
        document.querySelector('.share-btn').addEventListener('click', shareResult);

        // Resize
        window.addEventListener('resize', () => {
            GameView.buildGrid(GameModel.wordLen, GameModel.MAX_GUESSES);
        });

        // First visit help
        if (!localStorage.getItem('g6le_visited')) {
            localStorage.setItem('g6le_visited', '1');
            setTimeout(() => GameView.openModal('help-modal'), 400);
        }
    }

    function handleKey(k) {
        if (GameModel.gameOver) return;

        if (k === '⌫' || k === 'BACKSPACE') {
            if (GameModel.deleteLetter()) {
                GameView.updateTileText(GameModel.currentRow, GameModel.currentCol, '');
            }
        } else if (k === 'ENTER') {
            submitGuess();
        } else if (/^[A-Z]$/.test(k)) {
            const col = GameModel.currentCol;
            if (GameModel.typeLetter(k)) {
                GameView.updateTileText(GameModel.currentRow, col, k);
            }
        }
    }

    function submitGuess() {
        if (GameModel.currentCol < GameModel.wordLen) {
            GameView.shakeTiles(GameModel.currentRow, GameModel.wordLen);
            GameView.showToast('Not enough letters');
            return;
        }

        const outcome = GameModel.submitGuess();
        if (!outcome) return;

        const { guess, result, won, guessNum, isGameOver } = outcome;
        const row = GameModel.currentRow - 1;

        // Reveal tiles with animation
        result.forEach((state, c) => {
            setTimeout(() => {
                GameView.revealTile(row, c, state, false);
                GameView.updateKeyboard(guess[c], state);
            }, c * 180);
        });

        if (isGameOver) {
            setTimeout(() => {
                if (won) {
                    const msgs = ['🔥 SHEESH!', '🏆 GOAT BEHAVIOR', '💯 NOCAP', '🎯 RIZZ LEVEL: MAX', '👑 SLAY'];
                    GameView.showToast(msgs[Math.min(guessNum - 1, msgs.length - 1)]);
                } else {
                    GameView.showToast(`The word was ${GameModel.answer}`, 3000);
                }
                setTimeout(() => {
                    openStatsModal();
                    GameView.showResultSection(GameModel.answer, GameModel.getNextWordCountdown());
                }, 1600);
            }, GameModel.wordLen * 200 + 400);
        }
    }

    function replayGuess(word) {
        const replay = GameModel.replayGuess(word);
        if (!replay) return;

        const { row, word: w, result } = replay;
        for (let i = 0; i < w.length && i < GameModel.wordLen; i++) {
            GameView.updateTileText(row, i, w[i]);
        }
        result.forEach((state, c) => {
            GameView.revealTile(row, c, state, true);
            GameView.updateKeyboard(w[c], state);
        });
    }

    function restoreCompletedGame(stats) {
        const saved = GameModel.loadProgress();
        if (saved && saved.date === GameModel.getTodayString() && saved.guesses) {
            saved.guesses.forEach(word => replayGuess(word));
        }
        GameModel.gameOver = true;
        setTimeout(() => {
            openStatsModal();
            GameView.showResultSection(GameModel.answer, GameModel.getNextWordCountdown());
        }, 500);
    }

    function openStatsModal() {
        const stats = GameModel.loadStats();
        GameView.renderStats(stats, GameModel.answer, GameModel.MAX_GUESSES, GameModel.getTodayString());
        GameView.openModal('stats-modal');
    }

    function shareResult() {
        const text = GameModel.getShareText();

        if (navigator.clipboard) {
            navigator.clipboard.writeText(text)
                .then(() => GameView.showToast('Copied to clipboard! 📋'))
                .catch(() => fallbackCopy(text));
        } else if (navigator.share) {
            navigator.share({ text }).catch(() => {});
        } else {
            fallbackCopy(text);
        }
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        GameView.showToast('Copied to clipboard! 📋');
    }

    return { init };
})();

// ---- Boot ----
GameController.init();

