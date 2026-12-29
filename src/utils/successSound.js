export const prepareAudioContext = audioContextRef => {
    if (!window.AudioContext) return;

    try {
        if (!audioContextRef.current) {
            audioContextRef.current = new window.AudioContext();
        }
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume().catch(error => {
                console.warn('Could not enable confirmation sound:', error);
            });
        }
    } catch (audioError) {
        console.warn('Could not prepare confirmation sound:', audioError);
    }
};

export const playSuccessSound = audioContextRef => {
    const audioContext = audioContextRef.current;
    if (!audioContext || audioContext.state !== 'running') return;

    try {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const startTime = audioContext.currentTime;

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(659.25, startTime);
        oscillator.frequency.setValueAtTime(880, startTime + 0.13);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.16, startTime + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.42);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
        };
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.43);
    } catch (audioError) {
        console.warn('Could not play confirmation sound:', audioError);
    }
};

export const playClothStackSound = audioContextRef => {
    const audioContext = audioContextRef.current;
    if (!audioContext || audioContext.state !== 'running') return;

    try {
        const impactTime = audioContext.currentTime + 0.28;
        const thud = audioContext.createOscillator();
        const thudGain = audioContext.createGain();

        thud.type = 'sine';
        thud.frequency.setValueAtTime(125, impactTime);
        thud.frequency.exponentialRampToValueAtTime(55, impactTime + 0.18);
        thudGain.gain.setValueAtTime(0.0001, impactTime);
        thudGain.gain.exponentialRampToValueAtTime(0.2, impactTime + 0.012);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, impactTime + 0.2);
        thud.connect(thudGain);
        thudGain.connect(audioContext.destination);
        thud.onended = () => {
            thud.disconnect();
            thudGain.disconnect();
        };
        thud.start(impactTime);
        thud.stop(impactTime + 0.21);

        const sampleCount = Math.floor(audioContext.sampleRate * 0.1);
        const noiseBuffer = audioContext.createBuffer(1, sampleCount, audioContext.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let index = 0; index < sampleCount; index++) {
            samples[index] = (Math.random() * 2 - 1) * (1 - index / sampleCount);
        }

        const rustle = audioContext.createBufferSource();
        const rustleFilter = audioContext.createBiquadFilter();
        const rustleGain = audioContext.createGain();
        rustle.buffer = noiseBuffer;
        rustleFilter.type = 'lowpass';
        rustleFilter.frequency.setValueAtTime(900, impactTime);
        rustleGain.gain.setValueAtTime(0.0001, impactTime);
        rustleGain.gain.exponentialRampToValueAtTime(0.045, impactTime + 0.02);
        rustleGain.gain.exponentialRampToValueAtTime(0.0001, impactTime + 0.11);
        rustle.connect(rustleFilter);
        rustleFilter.connect(rustleGain);
        rustleGain.connect(audioContext.destination);
        rustle.onended = () => {
            rustle.disconnect();
            rustleFilter.disconnect();
            rustleGain.disconnect();
        };
        rustle.start(impactTime);
        rustle.stop(impactTime + 0.12);
    } catch (audioError) {
        console.warn('Could not play cloth stack sound:', audioError);
    }
};

export const closeAudioContext = audioContextRef => {
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== 'closed') {
        audioContext.close().catch(error => {
            console.warn('Could not close confirmation audio:', error);
        });
    }
};

export const playScissorCutSound = audioRef => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    audio.play().catch(error => {
        console.warn('Could not play scissor cutting sound:', error);
    });
};

export const stopScissorCutSound = audioRef => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;
};
