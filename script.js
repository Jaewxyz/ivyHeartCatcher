// Pixelated Love Website - Interactive Features
class PixelLoveApp {
    constructor() {
        this.currentPage = 'home';
        this.gameActive = false;
        this.gameScore = 0;
        this.heartsLeft = 5;
        this.gameTime = 30;
        this.gameInterval = null;
        this.gameTimer = null;
        this.currentLevel = 1;
        this.maxLevel = 6;
        this.unlockedLetters = [];
        this.letters = [
            "hi, i just wanted to say that i know it’s only been a couple of days, and i don’t want to sound dramatic, but i genuinely miss you.",
            "it feels weird lang din not talking to you like before. youve already become part of my everyday, and honestly, youre the only person i really want to talk to and share things with.",
            "even the little things matter to me—your random messages, your voice, or just knowing you’re there.",
            "i know we had our rough patch, but deep down, you’re still the person i want to share my everyday with.",
            "i don’t expect things to magically fix overnight, but i hope you’ll let me make it up to you.",
            "so here i am, i made this little website and game for you. maybe it’s cheesy, but it’s my way of saying i miss you, i love you, and i want you back, ivy."
        ];
        
        // Background music
        this.bgMusicInterval = null;
        this.currentBgMusic = null;
        this.audioContexts = []; // Track all audio contexts for cleanup
        
        // Difficulty settings for each level
        this.levelSettings = {
            1: { hearts: 5, time: 30, speed: 2, spawn: 1500, bombChance: 0.1, difficulty: 'EASY' },
            2: { hearts: 5, time: 25, speed: 2.5, spawn: 1300, bombChance: 0.15, difficulty: 'EASY' },
            3: { hearts: 5, time: 20, speed: 3, spawn: 1100, bombChance: 0.2, difficulty: 'MEDIUM' },
            4: { hearts: 5, time: 18, speed: 3.5, spawn: 900, bombChance: 0.25, difficulty: 'MEDIUM' },
            5: { hearts: 5, time: 15, speed: 4, spawn: 700, bombChance: 0.3, difficulty: 'HARD' },
            6: { hearts: 5, time: 12, speed: 4.5, spawn: 500, bombChance: 0.35, difficulty: 'EXPERT' }
        };

        // Different heart emojis to use
        this.heartEmojis = ['💖', '💝', '💗', '💓', '💕'];
        this.bombEmojis = ['💣'];
        
        this.init();
    }

    init() {
        // Clear any existing progress
        this.loadProgress();
        this.setupEventListeners();
        this.startHeartAnimation();
        this.showPage('home');
        this.updateLetterStates();
        this.updateGameUI();
        this.startHomeBgMusic();
    }

    setupEventListeners() {

        // Modal close events
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                this.closeModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    showPage(pageId) {
        // Play navigation sound
        if (pageId === 'game') {
            this.playGameStartSound();
        } else if (pageId === 'letters') {
            this.playLettersSound();
        } else {
            this.playButtonSound();
        }
        
        // Handle background music transitions
        if (pageId === 'game' && this.currentPage !== 'game') {
            this.stopBgMusic();
            this.startGameBgMusic();
        } else if (pageId === 'home' && this.currentPage !== 'home') {
            this.stopBgMusic();
            this.startHomeBgMusic();
        } else if (pageId === 'letters') {
            this.stopBgMusic();
            this.startHomeBgMusic(); // Use home music for letters page too
        }
        
        // Stop game if leaving game page
        if (this.currentPage === 'game' && pageId !== 'game') {
            this.stopGame();
        }
        
        // Hide all pages
        document.querySelectorAll('.page-section').forEach(page => {
            page.classList.add('hidden');
        });
        
        // Hide hero if not home
        const hero = document.getElementById('home');
        if (pageId === 'home') {
            hero.style.display = 'block';
        } else {
            hero.style.display = 'none';
        }
        
        // Show target page
        if (pageId !== 'home') {
            const targetPage = document.getElementById(pageId);
            if (targetPage) {
                targetPage.classList.remove('hidden');
            }
        }
        
        this.currentPage = pageId;
        
        // Reset game if on game page
        if (pageId === 'game') {
            this.resetGame();
        }
        
        // Update letters if on letters page
        if (pageId === 'letters') {
            this.updateLetterStates();
        }
    }

    loadProgress() {
        // Reset progress - always start fresh
        localStorage.removeItem('pixelLoveProgress');
        return [];
    }

    saveProgress() {
        localStorage.setItem('pixelLoveProgress', JSON.stringify(this.unlockedLetters));
    }

    updateLetterStates() {
        for (let i = 1; i <= this.maxLevel; i++) {
            const card = document.querySelector(`[data-level="${i}"]`);
            const lock = document.getElementById(`lock-${i}`);
            
            if (this.unlockedLetters.includes(i)) {
                card.classList.add('unlocked');
                card.classList.remove('locked');
                lock.textContent = '✅';
                lock.classList.add('unlocked');
            } else {
                card.classList.add('locked');
                card.classList.remove('unlocked');
                lock.textContent = '🔒';
                lock.classList.remove('unlocked');
            }
        }
    }

    updateGameUI() {
        // Find next level to play
        this.currentLevel = 1;
        for (let i = 1; i <= this.maxLevel; i++) {
            if (!this.unlockedLetters.includes(i)) {
                this.currentLevel = i;
                break;
            }
        }
        
        // Get current level settings
        const levelData = this.levelSettings[this.currentLevel];
        
        // Update game UI
        const currentLevelElements = document.querySelectorAll('#current-level');
        currentLevelElements.forEach(el => el.textContent = this.currentLevel);
        
        document.getElementById('letters-unlocked').textContent = `${this.unlockedLetters.length}/${this.maxLevel}`;
        
        const difficultyElements = document.querySelectorAll('#game-difficulty');
        difficultyElements.forEach(el => el.textContent = levelData ? levelData.difficulty : 'COMPLETE');
        
        // Update game message
        if (this.unlockedLetters.length === this.maxLevel) {
            document.getElementById('game-message').textContent = 'All 6 letters unlocked! You did it! 💕✨👑';
            document.getElementById('start-btn').innerHTML = '<span>🎉 COMPLETE!</span>';
            document.getElementById('start-btn').disabled = true;
        } else {
            const hearts = levelData ? levelData.hearts : 5;
            const time = levelData ? levelData.time : 30;
            const bombChance = levelData ? Math.round(levelData.bombChance * 100) : 10;
            document.getElementById('game-message').innerHTML = `
                <div class="game-instructions">
                    <div class="level-info">Level ${this.currentLevel}: Catch ${hearts} hearts in ${time}s!</div>
                    <div class="bomb-warning">Avoid bombs! They steal 5 seconds (${bombChance}% chance)</div>
                </div>
            `;
            document.getElementById('start-btn').innerHTML = '<span>▶ START LEVEL</span>';
            document.getElementById('start-btn').disabled = false;
        }
    }

    startHeartAnimation() {
        // Animate the love and missing bars
        setTimeout(() => {
            const loveFill = document.querySelector('.love-fill');
            const missingFill = document.querySelector('.missing-fill');
            
            if (loveFill) {
                loveFill.style.animation = 'fill-bar 3s ease-in-out forwards';
            }
            if (missingFill) {
                missingFill.style.animation = 'fill-bar 2s ease-in-out forwards';
            }
        }, 1000);
    }

 





    // Interactive floating elements
    makeSound(elementType) {
        // Just play sound, no visual effects
        this.playLoveSound();
    }



    // Game Functions
    startGame() {
        // If this is a "next level" start, update to next level first
        if (document.getElementById('start-btn').innerHTML.includes('NEXT LEVEL')) {
            this.updateGameUI(); // This will move to the next level
        }
        
        // Get current level settings
        const levelData = this.levelSettings[this.currentLevel];
        
        this.gameActive = true;
        this.gameScore = 0;
        this.heartsLeft = levelData.hearts;
        this.gameTime = levelData.time;
        
        // Update UI
        document.getElementById('game-score').textContent = this.gameScore;
        document.getElementById('hearts-left').textContent = this.heartsLeft;
        document.getElementById('game-time').textContent = this.gameTime;
        
        // Hide game message
        const gameMessage = document.getElementById('game-message');
        gameMessage.style.display = 'none';
        gameMessage.innerHTML = '';
        
        document.getElementById('start-btn').style.display = 'none';
        
        // Play game start sound
        this.playGameStartSound();
        
        // Start spawning hearts with level-specific spawn rate
        this.gameInterval = setInterval(() => {
            this.spawnHeart();
        }, levelData.spawn);
        
        // Start countdown timer
        this.gameTimer = setInterval(() => {
            this.gameTime--;
            document.getElementById('game-time').textContent = this.gameTime;
            
            if (this.gameTime <= 0) {
                this.endGame('Time\'s up! 💔');
            }
        }, 1000);
    }

    spawnHeart() {
        if (!this.gameActive) return;
        
        // Get current level settings
        const levelData = this.levelSettings[this.currentLevel];
        const gameArea = document.getElementById('game-area');
        
        // Decide if this should be a bomb or heart
        const isBomb = Math.random() < levelData.bombChance;
        
        const element = document.createElement('div');
        element.className = isBomb ? 'falling-bomb' : 'falling-heart';
        
        if (isBomb) {
            // Random bomb emoji
            element.textContent = this.bombEmojis[Math.floor(Math.random() * this.bombEmojis.length)];
        } else {
            // Random heart emoji
            element.textContent = this.heartEmojis[Math.floor(Math.random() * this.heartEmojis.length)];
        }
        
        // Random horizontal position
        const leftPosition = Math.random() * (gameArea.offsetWidth - 50);
        element.style.left = leftPosition + 'px';
        
        // Level-specific fall speed
        const baseDuration = 4;
        const speedMultiplier = levelData.speed / 2;
        const fallDuration = baseDuration / speedMultiplier;
        element.style.animationDuration = fallDuration + 's';
        
        // Add click handler
        element.addEventListener('click', (e) => {
            if (isBomb) {
                this.catchBomb(element, e);
            } else {
                this.catchHeart(element, e);
            }
        });
        
        gameArea.appendChild(element);
        
        // Remove element after animation
        setTimeout(() => {
            if (gameArea.contains(element)) {
                gameArea.removeChild(element);
            }
        }, fallDuration * 1000);
    }

    catchHeart(heart, event) {
        if (!this.gameActive) return;
        
        // Show score popup
        this.showScorePopup('+10', event.clientX, event.clientY, 'positive');
        
        // Remove heart
        heart.parentNode.removeChild(heart);
        
        // Update score
        this.gameScore += 10;
        this.heartsLeft--;
        
        // Update UI
        document.getElementById('game-score').textContent = this.gameScore;
        document.getElementById('hearts-left').textContent = this.heartsLeft;
        
        // Play catch sound effect
        this.playCatchSound();
        
        // Check win condition
        if (this.heartsLeft <= 0) {
            // Unlock current level letter
            if (!this.unlockedLetters.includes(this.currentLevel)) {
                this.unlockedLetters.push(this.currentLevel);
                this.saveProgress();
            }
            this.playWinSound();
            // Don't auto-proceed, let player see the result
            this.endGame(`Level ${this.currentLevel} Complete! 💕✨\nLetter ${this.currentLevel} unlocked!`, false);
        }
    }

    catchBomb(bomb, event) {
        if (!this.gameActive) return;
        
        // Show time penalty popup
        this.showScorePopup('-5s', event.clientX, event.clientY, 'negative');
        
        // Remove bomb
        bomb.parentNode.removeChild(bomb);
        
        // Decrease time (minimum 1 second)
        this.gameTime = Math.max(1, this.gameTime - 5);
        
        // Update UI
        document.getElementById('game-time').textContent = this.gameTime;
        
        // Play bomb sound
        this.playBombSound();
    }

    showScorePopup(text, x, y, type) {
        const popup = document.createElement('div');
        popup.className = `score-popup ${type}`;
        popup.textContent = text;
        popup.style.left = x + 'px';
        popup.style.top = y + 'px';
        popup.style.position = 'fixed';
        
        document.body.appendChild(popup);
        
        // Remove after animation
        setTimeout(() => {
            if (document.body.contains(popup)) {
                document.body.removeChild(popup);
            }
        }, 1000);
    }

    endGame(message, autoProceed = true) {
        this.gameActive = false;
        
        // Clear intervals
        if (this.gameInterval) {
            clearInterval(this.gameInterval);
            this.gameInterval = null;
        }
        if (this.gameTimer) {
            clearInterval(this.gameTimer);
            this.gameTimer = null;
        }
        
        // Clear remaining hearts and bombs
        const gameArea = document.getElementById('game-area');
        const fallingItems = gameArea.querySelectorAll('.falling-heart, .falling-bomb');
        fallingItems.forEach(item => item.remove());
        
        // Show result message in game area with nice styling
        const gameMessage = document.getElementById('game-message');
        
        if (message.includes('Time\'s up') || message.includes('failed')) {
            gameMessage.innerHTML = `
                <div class="result-display fail">
                    <div class="result-icon">💔</div>
                    <div class="result-text">Time's Up!</div>
                    <div class="result-subtitle">Try again to unlock Letter ${this.currentLevel}</div>
                </div>
            `;
            this.playFailSound();
            document.getElementById('start-btn').innerHTML = '<span>🔄 TRY AGAIN</span>';
        } else {
            gameMessage.innerHTML = `
                <div class="result-display success">
                    <div class="result-icon">💖</div>
                    <div class="result-text">Level ${this.currentLevel} Complete!</div>
                    <div class="result-subtitle">Letter ${this.currentLevel} unlocked! 💌</div>
                </div>
            `;
            this.playWinSound();
            
            // If all levels complete, show different button
            if (this.unlockedLetters.length >= this.maxLevel) {
                document.getElementById('start-btn').innerHTML = '<span>🎉 ALL COMPLETE!</span>';
            } else {
                document.getElementById('start-btn').innerHTML = '<span>▶ NEXT LEVEL</span>';
            }
        }
        
        // Make sure the message is visible and stays visible
        gameMessage.style.display = 'block';
        gameMessage.style.visibility = 'visible';
        gameMessage.style.opacity = '1';
        gameMessage.style.zIndex = '20';
        
        // Don't auto-update UI immediately - let player read the result
        // Show start button after a longer delay
        setTimeout(() => {
            document.getElementById('start-btn').style.display = 'inline-flex';
            
            // Only update UI if autoProceed is true (for failures, not for wins)
            if (autoProceed) {
                this.updateGameUI();
                this.updateLetterStates();
            }
        }, 2000); // Increased delay to 2 seconds to let player read
        
        // For wins, update UI only when player clicks next level
        if (!autoProceed) {
            // Update in background but don't change current level display yet
            setTimeout(() => {
                this.updateLetterStates(); // Update letter states immediately
            }, 500);
        }
    }

    stopGame() {
        if (this.gameActive) {
            this.endGame('Game stopped');
        }
    }

    resetGame() {
        this.stopGame();
        
        // Get current level settings
        const levelData = this.levelSettings[this.currentLevel];
        
        // Reset values
        this.gameScore = 0;
        this.heartsLeft = levelData ? levelData.hearts : 5;
        this.gameTime = levelData ? levelData.time : 30;
        
        // Reset UI
        document.getElementById('game-score').textContent = this.gameScore;
        document.getElementById('hearts-left').textContent = this.heartsLeft;
        document.getElementById('game-time').textContent = this.gameTime;
        document.getElementById('game-message').style.display = 'block';
        document.getElementById('start-btn').style.display = 'inline-flex';
        
        this.updateGameUI();
    }

    openLetter(letterNumber) {
        if (!this.unlockedLetters.includes(letterNumber)) {
            // Show locked message instead of redirecting
            this.showLockedLetterMessage(letterNumber);
            return;
        }
        
        // Show letter content
        document.getElementById('letter-modal-title').textContent = `LETTER ${letterNumber}`;
        document.getElementById('letter-file-name').textContent = `love_letter_${letterNumber}.txt`;
        
        const letterContent = document.getElementById('letter-content');
        letterContent.innerHTML = '<span class="cursor">|</span>';
        
        // Type out the letter
        this.typeLetterContent(this.letters[letterNumber - 1], letterContent);
        
        // Show modal
        document.getElementById('letter-modal').classList.remove('hidden');
        document.querySelector('.modal-overlay').classList.remove('hidden');
    }

    typeLetterContent(text, element) {
        let i = 0;
        const typeInterval = setInterval(() => {
            if (i < text.length) {
                element.innerHTML = text.substring(0, i + 1) + '<span class="cursor">|</span>';
                i++;
            } else {
                clearInterval(typeInterval);
                element.innerHTML = text + '<span class="cursor">|</span>';
            }
        }, 30);
    }

    showLockedLetterMessage(letterNumber) {
        // Create a modal to show locked letter message
        const modalHTML = `
            <div id="locked-letter-modal" class="modal">
                <div class="modal-content locked-letter-content">
                    <div class="modal-header">
                        <h3>🔒 LETTER ${letterNumber} LOCKED</h3>
                        <button class="close-btn" onclick="closeLockedLetterModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="locked-message">
                            <div class="locked-icon">🔒</div>
                                                         <div class="locked-text">
                                 <p>This letter is still locked!</p>
                                 <p>Complete Level ${letterNumber} in the game to unlock it.</p>
                             </div>
                        </div>
                        <div class="locked-buttons">
                            <button class="pixel-btn" onclick="closeLockedLetterModal(); showPage('game')">
                                <span>🎮 PLAY GAME</span>
                            </button>
                            <button class="pixel-btn secondary" onclick="closeLockedLetterModal()">
                                <span>❌ CLOSE</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing locked modal if any
        const existingModal = document.getElementById('locked-letter-modal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to page
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Play a locked sound
        this.playLockedSound();
    }

    // Background Music
    startHomeBgMusic() {
        this.stopBgMusic();
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            this.currentBgMusic = 'home';
            this.playHomeMelody();
        }
    }

    startGameBgMusic() {
        this.stopBgMusic();
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            this.currentBgMusic = 'game';
            this.playGameMelody();
        }
    }

    stopBgMusic() {
        if (this.bgMusicInterval) {
            clearTimeout(this.bgMusicInterval); // Use clearTimeout instead of clearInterval
            this.bgMusicInterval = null;
        }
        
        // Close all active audio contexts to prevent overlap
        this.audioContexts.forEach(ctx => {
            if (ctx && ctx.state !== 'closed') {
                ctx.close();
            }
        });
        this.audioContexts = [];
        
        this.currentBgMusic = null;
    }

    playHomeMelody() {
        if (this.currentBgMusic !== 'home') return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.audioContexts.push(audioContext); // Track this context
        
        // Sweet romantic melody - C major scale progression
        const melody = [
            { note: 523, duration: 0.5 }, // C
            { note: 659, duration: 0.5 }, // E
            { note: 784, duration: 0.5 }, // G
            { note: 1047, duration: 0.5 }, // C (octave)
            { note: 880, duration: 0.5 }, // A
            { note: 784, duration: 0.5 }, // G
            { note: 659, duration: 0.5 }, // E
            { note: 523, duration: 1.0 }, // C (longer)
            
            { note: 587, duration: 0.5 }, // D
            { note: 659, duration: 0.5 }, // E
            { note: 698, duration: 0.5 }, // F
            { note: 784, duration: 0.5 }, // G
            { note: 659, duration: 0.5 }, // E
            { note: 587, duration: 0.5 }, // D
            { note: 523, duration: 1.5 }, // C (longer)
        ];

        let currentTime = audioContext.currentTime;
        
        melody.forEach((note, index) => {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(note.note, currentTime);
            
            gainNode.gain.setValueAtTime(0, currentTime);
            gainNode.gain.linearRampToValueAtTime(0.1, currentTime + 0.05);
            gainNode.gain.setValueAtTime(0.1, currentTime + note.duration - 0.05);
            gainNode.gain.linearRampToValueAtTime(0, currentTime + note.duration);
            
            oscillator.start(currentTime);
            oscillator.stop(currentTime + note.duration);
            
            currentTime += note.duration;
        });

        // Loop the melody with overlap prevention
        const totalDuration = melody.reduce((sum, note) => sum + note.duration, 0);
        this.bgMusicInterval = setTimeout(() => {
            if (this.currentBgMusic === 'home') { // Only continue if still home music
                this.playHomeMelody();
            }
        }, totalDuration * 1000 + 1000); // Add 1 second pause between loops
    }

    playGameMelody() {
        if (this.currentBgMusic !== 'game') return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.audioContexts.push(audioContext); // Track this context
        
        // Mario-style fun rush melody - bouncy and playful! (FASTER!)
        const melody = [
            // Main Mario-like theme - bouncy and cheerful
            { note: 659, duration: 0.18 }, // E (bouncy, faster)
            { note: 659, duration: 0.18 }, // E (repeat for mario feel)
            { note: 0, duration: 0.09 },   // Rest (shorter)
            { note: 659, duration: 0.18 }, // E
            { note: 0, duration: 0.09 },   // Rest (shorter)
            { note: 523, duration: 0.18 }, // C
            { note: 659, duration: 0.18 }, // E
            { note: 0, duration: 0.09 },   // Rest (shorter)
            { note: 784, duration: 0.36 },  // G (long jump, faster!)
            { note: 0, duration: 0.36 },    // Rest (shorter)
            { note: 392, duration: 0.36 },  // G (low, like landing)
            
            // Second phrase - playful ascending
            { note: 523, duration: 0.18 }, // C
            { note: 0, duration: 0.18 },   // Rest
            { note: 392, duration: 0.18 }, // G (low)
            { note: 0, duration: 0.18 },   // Rest
            { note: 330, duration: 0.18 }, // E (lower)
            { note: 0, duration: 0.09 },   // Rest
            { note: 440, duration: 0.18 }, // A
            { note: 0, duration: 0.09 },   // Rest
            { note: 494, duration: 0.18 }, // B
            { note: 0, duration: 0.09 },   // Rest
            { note: 466, duration: 0.18 }, // Bb
            { note: 440, duration: 0.18 }, // A
            
            // Fun bouncy run (even faster!)
            { note: 392, duration: 0.14 },  // G
            { note: 659, duration: 0.14 },  // E (up!)
            { note: 784, duration: 0.14 },  // G 
            { note: 880, duration: 0.18 }, // A
            { note: 0, duration: 0.09 },   // Rest
            { note: 698, duration: 0.18 }, // F
            { note: 784, duration: 0.18 }, // G
            { note: 0, duration: 0.09 },   // Rest
            { note: 659, duration: 0.18 }, // E
            { note: 0, duration: 0.09 },   // Rest
            { note: 523, duration: 0.18 }, // C
            { note: 587, duration: 0.18 }, // D
            { note: 494, duration: 0.36 },  // B
        ];

        let currentTime = audioContext.currentTime;
        
        melody.forEach((note, index) => {
            if (note.note === 0) {
                // Rest/silence
                currentTime += note.duration;
                return;
            }
            
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.type = 'square'; // Classic 8-bit Mario sound
            oscillator.frequency.setValueAtTime(note.note, currentTime);
            
            gainNode.gain.setValueAtTime(0, currentTime);
            gainNode.gain.linearRampToValueAtTime(0.1, currentTime + 0.02); // Quick attack for bounce
            gainNode.gain.setValueAtTime(0.1, currentTime + note.duration - 0.05);
            gainNode.gain.linearRampToValueAtTime(0, currentTime + note.duration);
            
            oscillator.start(currentTime);
            oscillator.stop(currentTime + note.duration);
            
            currentTime += note.duration;
        });

        // Add Mario-style bouncy bass
        this.playMarioBass(audioContext);

        // Loop with perfect Mario timing (faster!) with overlap prevention
        const totalDuration = melody.reduce((sum, note) => sum + note.duration, 0);
        this.bgMusicInterval = setTimeout(() => {
            if (this.currentBgMusic === 'game') { // Only continue if still game music
                this.playGameMelody();
            }
        }, totalDuration * 1000 + 150); // Faster loop timing
    }

    playMarioBass(audioContext) {
        // Mario-style bouncy bass line (FASTER!)
        const bassPattern = [
            { note: 196, duration: 0.36 },  // G (bounce, faster)
            { note: 196, duration: 0.36 },  // G (bounce, faster)
            { note: 196, duration: 0.36 },  // G (bounce, faster)
            { note: 147, duration: 0.36 },  // D
            { note: 196, duration: 0.36 },  // G
            { note: 147, duration: 0.36 },  // D
            { note: 131, duration: 0.72 },  // C (longer but faster)
            
            { note: 131, duration: 0.36 },  // C
            { note: 131, duration: 0.36 },  // C
            { note: 98, duration: 0.36 },   // G (low)
            { note: 131, duration: 0.36 },  // C
            { note: 147, duration: 0.36 },  // D
            { note: 165, duration: 0.36 },  // E
            { note: 196, duration: 0.72 },  // G
        ];
        
        let bassTime = audioContext.currentTime;
        
        bassPattern.forEach((bassNote, index) => {
            const bassOsc = audioContext.createOscillator();
            const bassGain = audioContext.createGain();
            
            bassOsc.connect(bassGain);
            bassGain.connect(audioContext.destination);
            
            bassOsc.type = 'triangle'; // Warm bass like Mario
            bassOsc.frequency.setValueAtTime(bassNote.note, bassTime);
            
            bassGain.gain.setValueAtTime(0, bassTime);
            bassGain.gain.linearRampToValueAtTime(0.06, bassTime + 0.05); // Mario bass volume
            bassGain.gain.setValueAtTime(0.06, bassTime + bassNote.duration - 0.1);
            bassGain.gain.linearRampToValueAtTime(0, bassTime + bassNote.duration);
            
            bassOsc.start(bassTime);
            bassOsc.stop(bassTime + bassNote.duration);
            
            bassTime += bassNote.duration;
        });
    }

    // Audio
    playLoveSound() {
        const audio = document.getElementById('love-sound');
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(() => {
                // Ignore audio play errors (browser restrictions)
            });
        }
    }

    playCatchSound() {
        // Create a higher pitched beep sound for catching hearts
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        }
    }

    playGameStartSound() {
        // Create a game start sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(554, audioContext.currentTime + 0.1);
            oscillator.frequency.setValueAtTime(659, audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.2, audioContext.currentTime + 0.2);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        }
    }

    playWinSound() {
        // Create a victory sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Play a sequence of notes
            const notes = [523, 659, 784, 1047]; // C, E, G, C (one octave up)
            notes.forEach((freq, index) => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime + index * 0.2);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.2 + 0.2);
                
                oscillator.start(audioContext.currentTime + index * 0.2);
                oscillator.stop(audioContext.currentTime + index * 0.2 + 0.2);
            });
        }
    }

    playBombSound() {
        // Create an explosion sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Harsh descending explosion sound
            const frequencies = [800, 400, 200, 100];
            frequencies.forEach((freq, index) => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.type = 'sawtooth'; // Harsh sound
                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime + index * 0.05);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.05 + 0.1);
                
                oscillator.start(audioContext.currentTime + index * 0.05);
                oscillator.stop(audioContext.currentTime + index * 0.05 + 0.1);
            });
        }
    }

    playButtonSound() {
        // Button click sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        }
    }

    playLettersSound() {
        // Letters page sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Magical sound sequence
            const notes = [440, 554, 659, 880]; // A, C#, E, A
            notes.forEach((freq, index) => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime + index * 0.1);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.1 + 0.3);
                
                oscillator.start(audioContext.currentTime + index * 0.1);
                oscillator.stop(audioContext.currentTime + index * 0.1 + 0.3);
            });
        }
    }

    playHeartSound() {
        // Sweet heart click sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Create a lovely heart sound - ascending notes
            const notes = [523, 659, 784]; // C, E, G - happy triad
            notes.forEach((freq, index) => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime + index * 0.1);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.1 + 0.4);
                
                oscillator.start(audioContext.currentTime + index * 0.1);
                oscillator.stop(audioContext.currentTime + index * 0.1 + 0.4);
            });
            
            // Add a subtle bass note for warmth
            setTimeout(() => {
                const bassOsc = audioContext.createOscillator();
                const bassGain = audioContext.createGain();
                
                bassOsc.connect(bassGain);
                bassGain.connect(audioContext.destination);
                
                bassOsc.type = 'triangle';
                bassOsc.frequency.setValueAtTime(261, audioContext.currentTime); // Low C
                bassGain.gain.setValueAtTime(0.2, audioContext.currentTime);
                bassGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.6);
                
                bassOsc.start(audioContext.currentTime);
                bassOsc.stop(audioContext.currentTime + 0.6);
            }, 200);
        }
    }

    playFailSound() {
        // Sad fail sound
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Descending sad notes
            const notes = [440, 370, 311, 277]; // A to C#
            notes.forEach((freq, index) => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.type = 'triangle';
                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime + index * 0.3);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.3 + 0.5);
                
                oscillator.start(audioContext.currentTime + index * 0.3);
                oscillator.stop(audioContext.currentTime + index * 0.3 + 0.5);
            });
        }
    }

    playLockedSound() {
        // Locked sound - short negative beep
        if (typeof(AudioContext) !== "undefined" || typeof(webkitAudioContext) !== "undefined") {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(150, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        }
    }





    // Modal functions
    closeModal() {
        const modals = document.querySelectorAll('.modal');
        const overlay = document.querySelector('.modal-overlay');
        
        modals.forEach(modal => {
            modal.classList.add('hidden');
        });
        
        if (overlay) {
            overlay.classList.add('hidden');
        }
    }




}

// Global functions for HTML onclick events
function showPage(pageId) {
    if (window.pixelApp) {
        window.pixelApp.showPage(pageId);
    }
}



function closeModal() {
    if (window.pixelApp) {
        window.pixelApp.closeModal();
    }
}



function openLetter(letterNumber) {
    if (window.pixelApp) {
        window.pixelApp.openLetter(letterNumber);
    }
}

function playHeartSound() {
    if (window.pixelApp) {
        window.pixelApp.playHeartSound();
    }
}

function makeSound(type) {
    if (window.pixelApp) {
        window.pixelApp.makeSound(type);
    }
}





function startGame() {
    if (window.pixelApp) {
        window.pixelApp.startGame();
    }
}

function closeLockedLetterModal() {
    const modal = document.getElementById('locked-letter-modal');
    if (modal) {
        modal.remove();
    }
}



// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.pixelApp = new PixelLoveApp();
}); 