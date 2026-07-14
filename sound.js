// Web Audio API Synthesizer for Tic Tac Toe Sounds

class SoundEffectsController {
    constructor() {
        this.ctx = null;
        this.muted = false;
    }

    init() {
        if (!this.ctx) {
            // Lazy load AudioContext to conform to browser autoplay policy
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.ctx = new AudioContextClass();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    setMute(state) {
        this.muted = state;
    }

    createOscillator(type, freq, duration, gainStart, decayType = 'exponential') {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
        if (decayType === 'exponential' && gainStart > 0) {
            gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        } else {
            gainNode.gain.linearRampToValueAtTime(0, this.ctx.currentTime + duration);
        }

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playClick() {
        // High frequency clean sine wave decay
        this.createOscillator('sine', 880, 0.08, 0.1);
    }

    playReset() {
        // Retro pitch sweep up
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.3);

        gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.3);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
    }

    playWin() {
        // Upward arpeggio chord (C4, E4, G4, C5)
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
        notes.forEach((freq, idx) => {
            setTimeout(() => {
                this.createOscillator('sine', freq, 0.4, 0.15);
            }, idx * 100);
        });
    }

    playLoss() {
        // Sad descending pitch sweep/chords
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const notes = [392.00, 311.13, 261.63]; // G4, Eb4, C4
        notes.forEach((freq, idx) => {
            setTimeout(() => {
                this.createOscillator('sawtooth', freq, 0.08, 0.3);
            }, idx * 150);
        });
    }

    playDraw() {
        // Neutral beep pair
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        this.createOscillator('triangle', 330, 0.15, 0.15);
        setTimeout(() => {
            this.createOscillator('triangle', 330, 0.25, 0.15);
        }, 180);
    }
}

export const sounds = new SoundEffectsController();
