import { sounds } from './sound.js';

// Tic Tac Toe Core Game Application

class TicTacToeGame {
    constructor() {
        this.boardSize = 3;
        this.winLength = 3;
        this.gameMode = 'ai'; // 'pvp' or 'ai'
        this.aiDifficulty = 'impossible'; // 'easy', 'medium', 'impossible'
        this.player1Name = 'Player 1';
        this.player2Name = 'AI';
        
        // Markers: neon standard default
        this.markers = {
            p1: 'X',
            p2: 'O'
        };

        this.currentPlayer = 'p1'; // 'p1' or 'p2'
        this.board = []; // 1D array representing the board
        this.gameActive = true;
        
        // History for undo/redo
        this.history = [];
        this.redoStack = [];

        // Scoreboard
        this.scores = {
            p1: 0,
            p2: 0,
            draws: 0
        };

        // Theme & Sound state
        this.theme = 'dark';
        this.soundMuted = false;

        this.winningLine = null; // Coordinates of winning line
    }

    init() {
        this.loadSettingsAndStats();
        this.setupDOMReferences();
        this.bindEvents();
        this.resetBoard();
        this.applyTheme();
        this.updateScoreboardUI();
    }

    setupDOMReferences() {
        this.dom = {
            board: document.getElementById('game-board'),
            winLineSvg: document.getElementById('win-line-svg'),
            winLine: document.getElementById('win-line'),
            statusText: document.getElementById('status-text'),
            p1ScoreVal: document.getElementById('p1-score-val'),
            p2ScoreVal: document.getElementById('p2-score-val'),
            drawScoreVal: document.getElementById('draw-score-val'),
            p1ScoreLabel: document.getElementById('p1-score-label'),
            p2ScoreLabel: document.getElementById('p2-score-label'),
            
            // Toolbar controls
            btnUndo: document.getElementById('btn-undo'),
            btnRedo: document.getElementById('btn-redo'),
            btnReset: document.getElementById('btn-reset'),
            
            // Header config
            btnTheme: document.getElementById('btn-theme'),
            btnMute: document.getElementById('btn-mute'),
            btnSettings: document.getElementById('btn-settings'),
            
            // Settings Modal & elements
            modalSettings: document.getElementById('modal-settings'),
            modalClose: document.getElementById('modal-close'),
            selectSize: document.getElementById('select-size'),
            selectWinLength: document.getElementById('select-win-length'),
            selectMode: document.getElementById('select-mode'),
            selectDifficulty: document.getElementById('select-difficulty'),
            inputP1Name: document.getElementById('input-p1-name'),
            inputP2Name: document.getElementById('input-p2-name'),
            btnResetStats: document.getElementById('btn-reset-stats'),
            difficultyRow: document.getElementById('difficulty-row'),
            p2NameRow: document.getElementById('p2-name-row')
        };
    }

    bindEvents() {
        // Toolbar buttons
        this.dom.btnUndo.addEventListener('click', () => this.undoMove());
        this.dom.btnRedo.addEventListener('click', () => this.redoMove());
        this.dom.btnReset.addEventListener('click', () => {
            sounds.playReset();
            this.resetBoard();
        });

        // Header controls
        this.dom.btnTheme.addEventListener('click', () => this.toggleTheme());
        this.dom.btnMute.addEventListener('click', () => this.toggleMute());
        this.dom.btnSettings.addEventListener('click', () => this.showSettingsModal());
        
        // Modal close
        this.dom.modalClose.addEventListener('click', () => this.hideSettingsModal());
        this.dom.modalSettings.addEventListener('click', (e) => {
            if (e.target === this.dom.modalSettings) this.hideSettingsModal();
        });

        // Settings updates
        this.dom.selectSize.addEventListener('change', (e) => {
            this.boardSize = parseInt(e.target.value);
            this.updateWinLengthOptions();
            this.saveSettings();
            this.resetBoard();
        });

        this.dom.selectWinLength.addEventListener('change', (e) => {
            this.winLength = parseInt(e.target.value);
            this.saveSettings();
            this.resetBoard();
        });

        this.dom.selectMode.addEventListener('change', (e) => {
            this.gameMode = e.target.value;
            this.toggleDifficultyVisibility();
            this.updatePlayerNamesDefault();
            this.saveSettings();
            this.resetBoard();
        });

        this.dom.selectDifficulty.addEventListener('change', (e) => {
            this.aiDifficulty = e.target.value;
            this.saveSettings();
            this.resetBoard();
        });

        this.dom.inputP1Name.addEventListener('input', (e) => {
            this.player1Name = e.target.value.trim() || 'Player 1';
            this.saveSettings();
            this.updateScoreboardUI();
            this.updateStatusText();
        });

        this.dom.inputP2Name.addEventListener('input', (e) => {
            this.player2Name = e.target.value.trim() || (this.gameMode === 'ai' ? 'AI' : 'Player 2');
            this.saveSettings();
            this.updateScoreboardUI();
            this.updateStatusText();
        });

        this.dom.btnResetStats.addEventListener('click', () => {
            if (confirm('Are you sure you want to reset all scores?')) {
                this.scores = { p1: 0, p2: 0, draws: 0 };
                this.saveStats();
                this.updateScoreboardUI();
            }
        });

        // Custom Marker Selector
        document.querySelectorAll('.marker-selectors').forEach(selector => {
            const playerType = selector.dataset.player;
            selector.querySelectorAll('.marker-option').forEach(opt => {
                opt.addEventListener('click', () => {
                    selector.querySelectorAll('.marker-option').forEach(o => o.classList.remove('selected'));
                    opt.classList.add('selected');
                    this.markers[playerType] = opt.dataset.val;
                    this.saveSettings();
                    this.renderBoard();
                });
            });
        });
    }

    loadSettingsAndStats() {
        try {
            const savedSettings = localStorage.getItem('ttt_settings');
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                this.boardSize = settings.boardSize || 3;
                this.winLength = settings.winLength || 3;
                this.gameMode = settings.gameMode || 'ai';
                this.aiDifficulty = settings.aiDifficulty || 'impossible';
                this.player1Name = settings.player1Name || 'Player 1';
                this.player2Name = settings.player2Name || (this.gameMode === 'ai' ? 'AI' : 'Player 2');
                this.markers = settings.markers || { p1: 'X', p2: 'O' };
                this.theme = settings.theme || 'dark';
                this.soundMuted = settings.soundMuted || false;
            }
            sounds.setMute(this.soundMuted);

            const savedStats = localStorage.getItem('ttt_stats');
            if (savedStats) {
                this.scores = JSON.parse(savedStats);
            }
        } catch (e) {
            console.error('Failed to load settings or stats', e);
        }
    }

    saveSettings() {
        const settings = {
            boardSize: this.boardSize,
            winLength: this.winLength,
            gameMode: this.gameMode,
            aiDifficulty: this.aiDifficulty,
            player1Name: this.player1Name,
            player2Name: this.player2Name,
            markers: this.markers,
            theme: this.theme,
            soundMuted: this.soundMuted
        };
        localStorage.setItem('ttt_settings', JSON.stringify(settings));
    }

    saveStats() {
        localStorage.setItem('ttt_stats', JSON.stringify(this.scores));
    }

    updateWinLengthOptions() {
        const select = this.dom.selectWinLength;
        select.innerHTML = '';
        
        let minWin = 3;
        let maxWin = this.boardSize;

        for (let i = minWin; i <= maxWin; i++) {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = `${i} in a row`;
            if (i === this.winLength || (i === maxWin && this.winLength > maxWin)) {
                opt.selected = true;
                this.winLength = i;
            }
            select.appendChild(opt);
        }
    }

    toggleDifficultyVisibility() {
        if (this.gameMode === 'ai') {
            this.dom.difficultyRow.style.display = 'flex';
            this.dom.p2NameRow.style.display = 'none';
        } else {
            this.dom.difficultyRow.style.display = 'none';
            this.dom.p2NameRow.style.display = 'flex';
        }
    }

    updatePlayerNamesDefault() {
        if (this.gameMode === 'ai') {
            this.player2Name = 'AI';
            this.dom.inputP2Name.value = 'AI';
        } else {
            this.player2Name = 'Player 2';
            this.dom.inputP2Name.value = 'Player 2';
        }
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme();
        this.saveSettings();
    }

    applyTheme() {
        document.body.setAttribute('data-theme', this.theme);
        const icon = this.dom.btnTheme.querySelector('i');
        if (this.theme === 'light') {
            icon.className = 'fas fa-moon';
        } else {
            icon.className = 'fas fa-sun';
        }
    }

    toggleMute() {
        this.soundMuted = sounds.toggleMute();
        this.applyMuteUI();
        this.saveSettings();
    }

    applyMuteUI() {
        const icon = this.dom.btnMute.querySelector('i');
        if (this.soundMuted) {
            icon.className = 'fas fa-volume-mute';
            this.dom.btnMute.style.borderColor = 'var(--player-o-color)';
        } else {
            icon.className = 'fas fa-volume-up';
            this.dom.btnMute.style.borderColor = 'var(--panel-border)';
        }
    }

    showSettingsModal() {
        // Sync modal fields with current settings
        this.dom.selectSize.value = this.boardSize;
        this.updateWinLengthOptions();
        this.dom.selectWinLength.value = this.winLength;
        this.dom.selectMode.value = this.gameMode;
        this.dom.selectDifficulty.value = this.aiDifficulty;
        this.dom.inputP1Name.value = this.player1Name;
        this.dom.inputP2Name.value = this.player2Name;
        this.toggleDifficultyVisibility();
        this.applyMuteUI();

        // Sync markers in selector
        document.querySelectorAll('.marker-selectors').forEach(selector => {
            const playerType = selector.dataset.player;
            selector.querySelectorAll('.marker-option').forEach(opt => {
                if (opt.dataset.val === this.markers[playerType]) {
                    opt.classList.add('selected');
                } else {
                    opt.classList.remove('selected');
                }
            });
        });

        this.dom.modalSettings.classList.add('active');
    }

    hideSettingsModal() {
        this.dom.modalSettings.classList.remove('active');
    }

    resetBoard() {
        this.board = Array(this.boardSize * this.boardSize).fill(null);
        this.currentPlayer = 'p1';
        this.gameActive = true;
        this.history = [];
        this.redoStack = [];
        this.winningLine = null;
        
        // Hide win line SVG
        this.dom.winLineSvg.style.display = 'none';
        this.dom.winLine.setAttribute('x1', 0);
        this.dom.winLine.setAttribute('y1', 0);
        this.dom.winLine.setAttribute('x2', 0);
        this.dom.winLine.setAttribute('y2', 0);
        this.dom.winLine.classList.remove('win-line');

        // Dynamically configure grid css
        document.documentElement.style.setProperty('--board-size', this.boardSize);

        this.renderBoard();
        this.updateStatusText();
        this.updateButtonStates();
        this.updateScoreboardUI();
    }

    renderBoard() {
        this.dom.board.innerHTML = '';
        for (let i = 0; i < this.board.length; i++) {
            const cell = document.createElement('button');
            cell.className = 'cell';
            cell.dataset.index = i;
            
            // Dynamic flat grid borders
            const r = Math.floor(i / this.boardSize);
            const c = i % this.boardSize;
            if (c < this.boardSize - 1) {
                cell.style.borderRight = '6px solid var(--grid-line)';
            }
            if (r < this.boardSize - 1) {
                cell.style.borderBottom = '6px solid var(--grid-line)';
            }

            const val = this.board[i];
            if (val) {
                cell.appendChild(this.createMarkerElement(val));
            }

            cell.addEventListener('click', () => this.handleCellClick(i));
            this.dom.board.appendChild(cell);
        }
    }

    createMarkerElement(playerKey) {
        const marker = this.markers[playerKey];
        if (marker === 'X') {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 100 100');
            svg.setAttribute('class', 'marker-svg');
            svg.innerHTML = `
                <line x1="20" y1="20" x2="80" y2="80" class="marker-x path-draw" />
                <line x1="80" y1="20" x2="20" y2="80" class="marker-x path-draw" style="animation-delay: 0.1s" />
            `;
            return svg;
        } else if (marker === 'O') {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 100 100');
            svg.setAttribute('class', 'marker-svg');
            svg.innerHTML = `
                <circle cx="50" cy="50" r="30" class="marker-o path-draw" />
            `;
            return svg;
        } else {
            // Emojis or other text symbols
            const span = document.createElement('span');
            span.className = `marker-text ${playerKey === 'p1' ? 'status-highlight-x' : 'status-highlight-o'}`;
            span.textContent = marker;
            return span;
        }
    }

    handleCellClick(idx) {
        if (!this.gameActive || this.board[idx] !== null) {
            if (this.board[idx] !== null && this.gameActive) {
                // shake board on invalid move
                this.shakeCell(idx);
            }
            return;
        }

        // Process Move
        this.makeMove(idx);

        // If mode is AI and it's AI turn, run AI
        if (this.gameActive && this.gameMode === 'ai' && this.currentPlayer === 'p2') {
            // Add subtle delay to simulate thinking and make it feel more premium
            this.dom.board.style.pointerEvents = 'none';
            setTimeout(() => {
                const aiMove = this.getAIMove();
                if (aiMove !== null) {
                    this.makeMove(aiMove);
                }
                this.dom.board.style.pointerEvents = 'all';
            }, 500);
        }
    }

    shakeCell(idx) {
        const cell = this.dom.board.children[idx];
        if (cell) {
            cell.classList.add('shake');
            setTimeout(() => cell.classList.remove('shake'), 300);
        }
    }

    makeMove(idx) {
        // Record history for Undo
        this.history.push([...this.board]);
        this.redoStack = []; // Clear redo stack on new move

        this.board[idx] = this.currentPlayer;
        sounds.playClick();
        this.renderBoard();
        
        // Check game ending conditions
        const winResult = this.checkWin(this.board);
        if (winResult) {
            this.handleGameWin(winResult);
        } else if (this.board.every(cell => cell !== null)) {
            this.handleGameDraw();
        } else {
            // Switch player
            this.currentPlayer = this.currentPlayer === 'p1' ? 'p2' : 'p1';
            this.updateStatusText();
        }
        
        this.updateButtonStates();
    }

    undoMove() {
        if (this.history.length === 0) return;
        
        this.redoStack.push([...this.board]);
        this.board = this.history.pop();
        
        // Adjust current player back
        if (this.gameMode === 'ai') {
            // In AI mode, undoing must step back a full round (Player move + AI move) if the AI just moved,
            // or if the game ended on AI's turn.
            if (this.history.length > 0) {
                this.redoStack.push([...this.board]);
                this.board = this.history.pop();
            }
            this.currentPlayer = 'p1';
        } else {
            this.currentPlayer = this.currentPlayer === 'p1' ? 'p2' : 'p1';
        }

        this.gameActive = true;
        this.winningLine = null;
        
        // Hide win line
        this.dom.winLineSvg.style.display = 'none';
        this.dom.winLine.classList.remove('win-line');
        
        sounds.playReset();
        this.renderBoard();
        this.updateStatusText();
        this.updateButtonStates();
    }

    redoMove() {
        if (this.redoStack.length === 0) return;

        this.history.push([...this.board]);
        this.board = this.redoStack.pop();

        if (this.gameMode === 'ai' && this.redoStack.length > 0) {
            this.history.push([...this.board]);
            this.board = this.redoStack.pop();
        }

        // Re-calculate current player and status
        const winResult = this.checkWin(this.board);
        if (winResult) {
            this.handleGameWin(winResult);
        } else if (this.board.every(cell => cell !== null)) {
            this.handleGameDraw();
        } else {
            // Find who is next
            const p1Moves = this.board.filter(c => c === 'p1').length;
            const p2Moves = this.board.filter(c => c === 'p2').length;
            this.currentPlayer = p1Moves <= p2Moves ? 'p1' : 'p2';
            this.updateStatusText();
        }

        sounds.playClick();
        this.renderBoard();
        this.updateButtonStates();
    }

    updateButtonStates() {
        this.dom.btnUndo.disabled = this.history.length === 0;
        this.dom.btnRedo.disabled = this.redoStack.length === 0;
    }

    updateStatusText() {
        if (!this.gameActive) return;

        const name = this.currentPlayer === 'p1' ? this.player1Name : this.player2Name;
        const colorClass = this.currentPlayer === 'p1' ? 'status-highlight-x' : 'status-highlight-o';
        this.dom.statusText.innerHTML = `It's <span class="${colorClass}">${name}</span>'s turn`;
    }

    updateScoreboardUI() {
        this.dom.p1ScoreLabel.textContent = this.player1Name;
        this.dom.p2ScoreLabel.textContent = this.player2Name;

        this.dom.p1ScoreVal.textContent = this.scores.p1;
        this.dom.p2ScoreVal.textContent = this.scores.p2;
        this.dom.drawScoreVal.textContent = this.scores.draws;

        // Highlight active scoreboard card
        const cardP1 = document.getElementById('card-p1');
        const cardP2 = document.getElementById('card-p2');
        if (this.gameActive) {
            if (this.currentPlayer === 'p1') {
                cardP1.classList.add('active-p1');
                cardP2.classList.remove('active-p2');
            } else {
                cardP1.classList.remove('active-p1');
                cardP2.classList.add('active-p2');
            }
        } else {
            cardP1.classList.remove('active-p1');
            cardP2.classList.remove('active-p2');
        }
    }

    checkWin(boardState) {
        const size = this.boardSize;
        const target = this.winLength;

        // Check horizontal, vertical, diagonal lines
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const player = boardState[r * size + c];
                if (!player) continue;

                // Check Horizontal (Right)
                if (c + target <= size) {
                    let win = true;
                    let cells = [];
                    for (let i = 0; i < target; i++) {
                        const idx = r * size + (c + i);
                        cells.push(idx);
                        if (boardState[idx] !== player) {
                            win = false;
                            break;
                        }
                    }
                    if (win) return { player, cells, direction: 'horizontal' };
                }

                // Check Vertical (Down)
                if (r + target <= size) {
                    let win = true;
                    let cells = [];
                    for (let i = 0; i < target; i++) {
                        const idx = (r + i) * size + c;
                        cells.push(idx);
                        if (boardState[idx] !== player) {
                            win = false;
                            break;
                        }
                    }
                    if (win) return { player, cells, direction: 'vertical' };
                }

                // Check Diagonal Down-Right
                if (r + target <= size && c + target <= size) {
                    let win = true;
                    let cells = [];
                    for (let i = 0; i < target; i++) {
                        const idx = (r + i) * size + (c + i);
                        cells.push(idx);
                        if (boardState[idx] !== player) {
                            win = false;
                            break;
                        }
                    }
                    if (win) return { player, cells, direction: 'diag-down-right' };
                }

                // Check Diagonal Down-Left (Anti-diagonal)
                if (r + target <= size && c - target + 1 >= 0) {
                    let win = true;
                    let cells = [];
                    for (let i = 0; i < target; i++) {
                        const idx = (r + i) * size + (c - i);
                        cells.push(idx);
                        if (boardState[idx] !== player) {
                            win = false;
                            break;
                        }
                    }
                    if (win) return { player, cells, direction: 'diag-down-left' };
                }
            }
        }
        return null;
    }

    handleGameWin(winResult) {
        this.gameActive = false;
        const winner = winResult.player;
        const winCells = winResult.cells;

        // Play Win or Loss sounds
        if (this.gameMode === 'ai') {
            if (winner === 'p1') {
                sounds.playWin();
                this.scores.p1++;
            } else {
                sounds.playLoss();
                this.scores.p2++;
            }
        } else {
            sounds.playWin();
            if (winner === 'p1') this.scores.p1++;
            else this.scores.p2++;
        }

        this.saveStats();
        this.updateScoreboardUI();

        // Status banner update
        const winnerName = winner === 'p1' ? this.player1Name : this.player2Name;
        const colorClass = winner === 'p1' ? 'status-highlight-x' : 'status-highlight-o';
        this.dom.statusText.innerHTML = `<span class="${colorClass}">${winnerName} wins the match!</span>`;

        // Render winning line SVG overlay
        this.drawWinningLine(winCells);
        this.triggerWinConfetti(winCells);
    }

    handleGameDraw() {
        this.gameActive = false;
        sounds.playDraw();
        this.scores.draws++;
        this.saveStats();
        this.updateScoreboardUI();
        this.dom.statusText.innerHTML = `It's a draw! Spectacular match!`;
    }

    drawWinningLine(cells) {
        const boardRect = this.dom.board.getBoundingClientRect();
        
        // Find center points of starting and ending cells
        const startCell = this.dom.board.children[cells[0]];
        const endCell = this.dom.board.children[cells[cells.length - 1]];

        const startRect = startCell.getBoundingClientRect();
        const endRect = endCell.getBoundingClientRect();

        const x1 = (startRect.left + startRect.width / 2) - boardRect.left;
        const y1 = (startRect.top + startRect.height / 2) - boardRect.top;
        
        const x2 = (endRect.left + endRect.width / 2) - boardRect.left;
        const y2 = (endRect.top + endRect.height / 2) - boardRect.top;

        this.dom.winLine.setAttribute('x1', x1);
        this.dom.winLine.setAttribute('y1', y1);
        this.dom.winLine.setAttribute('x2', x2);
        this.dom.winLine.setAttribute('y2', y2);

        this.dom.winLineSvg.style.display = 'block';
        this.dom.winLine.classList.add('win-line');
    }

    triggerWinConfetti(winningIndices) {
        // Create premium floating particles originating from winning cells
        winningIndices.forEach(idx => {
            const cell = this.dom.board.children[idx];
            const rect = cell.getBoundingClientRect();
            const originX = rect.left + rect.width / 2;
            const originY = rect.top + rect.height / 2;

            for (let i = 0; i < 15; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                
                // Random neon color
                const isP1 = this.board[idx] === 'p1';
                particle.style.background = isP1 ? 'var(--player-x-color)' : 'var(--player-o-color)';
                particle.style.boxShadow = `0 0 8px ${isP1 ? 'var(--player-x-glow)' : 'var(--player-o-glow)'}`;

                // Positioning
                particle.style.left = `${originX}px`;
                particle.style.top = `${originY}px`;

                // Multi-directional trajectory
                const angle = Math.random() * Math.PI * 2;
                const distance = 50 + Math.random() * 100;
                const tx = Math.cos(angle) * distance;
                const ty = Math.sin(angle) * distance - 30; // Float upwards slightly

                particle.style.setProperty('--tx', `${tx}px`);
                particle.style.setProperty('--ty', `${ty}px`);

                document.body.appendChild(particle);

                // Auto-cleanup particle element
                setTimeout(() => particle.remove(), 1200);
            }
        });
    }

    // AI MOVE LOGIC CONTROLLER
    getAIMove() {
        const available = this.board.map((val, idx) => val === null ? idx : null).filter(val => val !== null);
        if (available.length === 0) return null;

        if (this.aiDifficulty === 'easy') {
            return available[Math.floor(Math.random() * available.length)];
        }

        if (this.aiDifficulty === 'medium') {
            // Heuristics:
            // 1. Take immediate win if available
            for (let move of available) {
                const tempBoard = [...this.board];
                tempBoard[move] = 'p2';
                if (this.checkWin(tempBoard)) return move;
            }
            // 2. Block player immediate win if available
            for (let move of available) {
                const tempBoard = [...this.board];
                tempBoard[move] = 'p1';
                if (this.checkWin(tempBoard)) return move;
            }
            // 3. Fallback: Prefer Center, then random
            const center = Math.floor((this.boardSize * this.boardSize) / 2);
            if (available.includes(center)) return center;
            return available[Math.floor(Math.random() * available.length)];
        }

        // Impossible: Optimal Minimax
        // For 3x3, full depth (up to 9) is immediate.
        // For 4x4 or 5x5, we must set a max depth limit to prevent browser freezing.
        const maxDepth = this.boardSize === 3 ? 9 : (this.boardSize === 4 ? 5 : 4);
        let bestScore = -Infinity;
        let bestMove = available[0];

        // Alpha-Beta Pruning boundaries
        let alpha = -Infinity;
        let beta = Infinity;

        // Prioritize moves: center first, then outer edges
        const center = Math.floor((this.boardSize * this.boardSize) / 2);
        available.sort((a, b) => {
            if (a === center) return -1;
            if (b === center) return 1;
            return 0;
        });

        for (let move of available) {
            this.board[move] = 'p2';
            let score = this.minimax(this.board, 0, false, alpha, beta, maxDepth);
            this.board[move] = null;

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        return bestMove;
    }

    // Minimax search with Alpha-Beta Pruning
    minimax(boardState, depth, isMaximizing, alpha, beta, maxDepth) {
        // Quick terminal evaluation
        const win = this.checkWin(boardState);
        if (win) {
            return win.player === 'p2' ? (100 - depth) : (depth - 100);
        }
        if (boardState.every(c => c !== null) || depth >= maxDepth) {
            // Heuristic evaluation if hit max depth limit without a direct win
            return this.evaluateHeuristic(boardState);
        }

        const available = [];
        for (let i = 0; i < boardState.length; i++) {
            if (boardState[i] === null) available.push(i);
        }

        if (isMaximizing) {
            let maxEval = -Infinity;
            for (let move of available) {
                boardState[move] = 'p2';
                let score = this.minimax(boardState, depth + 1, false, alpha, beta, maxDepth);
                boardState[move] = null;
                maxEval = Math.max(maxEval, score);
                alpha = Math.max(alpha, score);
                if (beta <= alpha) break; // Prune
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (let move of available) {
                boardState[move] = 'p1';
                let score = this.minimax(boardState, depth + 1, true, alpha, beta, maxDepth);
                boardState[move] = null;
                minEval = Math.min(minEval, score);
                beta = Math.min(beta, score);
                if (beta <= alpha) break; // Prune
            }
            return minEval;
        }
    }

    // Simple heuristic evaluator for incomplete games (large grids)
    evaluateHeuristic(boardState) {
        // Evaluate counts of player segments
        // Return difference in possible threads
        let score = 0;
        const size = this.boardSize;
        const target = this.winLength;

        // Iterate rows/cols/diags
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                // Horizontal
                if (c + target <= size) {
                    let p1Count = 0, p2Count = 0;
                    for (let i = 0; i < target; i++) {
                        const val = boardState[r * size + (c + i)];
                        if (val === 'p1') p1Count++;
                        else if (val === 'p2') p2Count++;
                    }
                    score += this.scoreSegment(p1Count, p2Count);
                }

                // Vertical
                if (r + target <= size) {
                    let p1Count = 0, p2Count = 0;
                    for (let i = 0; i < target; i++) {
                        const val = boardState[(r + i) * size + c];
                        if (val === 'p1') p1Count++;
                        else if (val === 'p2') p2Count++;
                    }
                    score += this.scoreSegment(p1Count, p2Count);
                }

                // Diagonal Down-Right
                if (r + target <= size && c + target <= size) {
                    let p1Count = 0, p2Count = 0;
                    for (let i = 0; i < target; i++) {
                        const val = boardState[(r + i) * size + (c + i)];
                        if (val === 'p1') p1Count++;
                        else if (val === 'p2') p2Count++;
                    }
                    score += this.scoreSegment(p1Count, p2Count);
                }
            }
        }
        return score;
    }

    scoreSegment(p1Count, p2Count) {
        // Evaluate threat levels on lines
        // p2 is Maximizing, p1 is Minimizing
        if (p1Count > 0 && p2Count > 0) return 0; // Blocked segment
        if (p2Count > 0) {
            if (p2Count === this.winLength - 1) return 10;
            if (p2Count === this.winLength - 2) return 3;
            return 1;
        }
        if (p1Count > 0) {
            if (p1Count === this.winLength - 1) return -10;
            if (p1Count === this.winLength - 2) return -3;
            return -1;
        }
        return 0;
    }
}

// Instantiate game instance on DOM content load
document.addEventListener('DOMContentLoaded', () => {
    const game = new TicTacToeGame();
    game.init();
});
