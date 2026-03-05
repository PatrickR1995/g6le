// ============================================================
//  MODEL — Game data, word list, stats, and persistence
// ============================================================

const GameModel = (() => {
    // 🔧 WORD LIST — edit this array to add your inside jokes!
    const WORD_LIST = [
        "DRUIDS",
        "CARBON",
        "DEXTER",
        "AUTISTIC",
        "WROTEOFF",
        "SKIPIDYBAP",
        "GENUINE",
        "ARNASMAN",
        "MOONEY",
        "NATHAN",
    ];

    const MAX_GUESSES = 6;
    const KEYBOARD_ROWS = [
        ['Q','W','E','R','T','Y','U','I','O','P'],
        ['A','S','D','F','G','H','J','K','L'],
        ['ENTER','Z','X','C','V','B','N','M','BACKSPACE']
    ];

    // ---- State ----
    let answer = '';
    let wordLen = 5;
    let currentRow = 0;
    let currentCol = 0;
    let board = [];
    let gameOver = false;
    let shareEmojis = [];
    let todayIndex = 0;

    // ---- Date & Word ----
    function getTodayIndex() {
        const epoch = new Date('2026-03-05');
        const now = new Date();
        const diff = Math.floor((now - epoch) / (1000 * 60 * 60 * 24));
        return diff % WORD_LIST.length;
    }

    function getTodayString() {
        return new Date().toISOString().slice(0, 10);
    }

    // ---- Stats persistence ----
    function defaultStats() {
        return {
            played: 0, wins: 0, streak: 0, maxStreak: 0,
            dist: Array(MAX_GUESSES + 1).fill(0),
            lastDate: '', lastResult: null, lastAnswer: ''
        };
    }

    function loadStats() {
        try {
            return JSON.parse(localStorage.getItem('g6le_stats')) || defaultStats();
        } catch {
            return defaultStats();
        }
    }

    function saveStats(s) {
        localStorage.setItem('g6le_stats', JSON.stringify(s));
    }

    // ---- Progress persistence ----
    function loadProgress() {
        try {
            return JSON.parse(localStorage.getItem('g6le_progress'));
        } catch {
            return null;
        }
    }

    function saveProgress(guess) {
        try {
            const saved = loadProgress() || { date: getTodayString(), guesses: [] };
            if (saved.date !== getTodayString()) {
                localStorage.setItem('g6le_progress', JSON.stringify({ date: getTodayString(), guesses: [guess] }));
            } else {
                saved.guesses.push(guess);
                localStorage.setItem('g6le_progress', JSON.stringify(saved));
            }
        } catch {}
    }

    // ---- Game logic ----
    function initState() {
        todayIndex = getTodayIndex();
        answer = WORD_LIST[todayIndex].toUpperCase();
        wordLen = answer.length;
        board = Array.from({ length: MAX_GUESSES }, () => Array(wordLen).fill(''));
        shareEmojis = [];
        currentRow = 0;
        currentCol = 0;
        gameOver = false;
    }

    function getResult(guess) {
        const result = Array(wordLen).fill('absent');
        const answerArr = answer.split('');
        const guessArr = guess.split('');
        const used = Array(wordLen).fill(false);

        // First pass: correct
        guessArr.forEach((l, i) => {
            if (l === answerArr[i]) { result[i] = 'correct'; used[i] = true; }
        });

        // Second pass: present
        guessArr.forEach((l, i) => {
            if (result[i] === 'correct') return;
            const j = answerArr.findIndex((a, idx) => a === l && !used[idx]);
            if (j !== -1) { result[i] = 'present'; used[j] = true; }
        });

        return result;
    }

    function typeLetter(letter) {
        if (gameOver || currentCol >= wordLen) return false;
        board[currentRow][currentCol] = letter;
        currentCol++;
        return true;
    }

    function deleteLetter() {
        if (gameOver || currentCol <= 0) return false;
        currentCol--;
        board[currentRow][currentCol] = '';
        return true;
    }

    function submitGuess() {
        if (gameOver || currentCol < wordLen) return null;

        const guess = board[currentRow].join('');
        const result = getResult(guess);
        const won = guess === answer;
        const guessNum = currentRow + 1;

        const emojiRow = result.map(r => r === 'correct' ? '🟩' : r === 'present' ? '🟨' : '⬛').join('');
        shareEmojis.push(emojiRow);

        currentRow++;
        currentCol = 0;

        saveProgress(guess);

        const isGameOver = won || currentRow >= MAX_GUESSES;
        if (isGameOver) {
            gameOver = true;
            const stats = loadStats();
            stats.played++;
            if (won) {
                stats.wins++;
                stats.streak++;
                stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
                stats.dist[guessNum] = (stats.dist[guessNum] || 0) + 1;
                stats.lastResult = 'win';
            } else {
                stats.streak = 0;
                stats.dist[0] = (stats.dist[0] || 0) + 1;
                stats.lastResult = 'loss';
            }
            stats.lastDate = getTodayString();
            stats.lastAnswer = answer;
            saveStats(stats);
        }

        return { guess, result, won, guessNum, isGameOver };
    }

    function replayGuess(word) {
        if (!word) return null;
        for (let i = 0; i < word.length && i < wordLen; i++) {
            board[currentRow][i] = word[i];
        }
        const result = getResult(word);
        const emojiRow = result.map(r => r === 'correct' ? '🟩' : r === 'present' ? '🟨' : '⬛').join('');
        shareEmojis.push(emojiRow);

        const row = currentRow;
        currentRow++;
        currentCol = 0;
        return { row, word, result };
    }

    function getShareText() {
        const stats = loadStats();
        const won = stats.lastResult === 'win';
        const guessCount = won ? shareEmojis.length : 'X';
        return `G6le #${todayIndex + 1} ${guessCount}/${MAX_GUESSES}\n\n${shareEmojis.join('\n')}\n\nhttps://g6le.pages.dev/`;
    }

    function getNextWordCountdown() {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        const diff = tomorrow - now;
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        return `Next word in ${h}h ${m}m`;
    }

    // ---- Public API ----
    return {
        get WORD_LIST() { return WORD_LIST; },
        get MAX_GUESSES() { return MAX_GUESSES; },
        get KEYBOARD_ROWS() { return KEYBOARD_ROWS; },
        get answer() { return answer; },
        get wordLen() { return wordLen; },
        get currentRow() { return currentRow; },
        get currentCol() { return currentCol; },
        get board() { return board; },
        get gameOver() { return gameOver; },
        set gameOver(v) { gameOver = v; },
        get shareEmojis() { return shareEmojis; },
        get todayIndex() { return todayIndex; },

        getTodayString,
        loadStats,
        saveStats,
        loadProgress,
        saveProgress,
        initState,
        getResult,
        typeLetter,
        deleteLetter,
        submitGuess,
        replayGuess,
        getShareText,
        getNextWordCountdown,
    };
})();

