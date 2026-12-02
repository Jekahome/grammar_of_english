 'use strict';

/**
 * Records microphone audio and stops automatically after a pause.
 * The caller supplies only the generated HTMLAudioElement.
 * Speech recognition stays in the existing EditorVoice class.
 */
class Record {
    #audio;
    #stream = null;
    #recorder = null;
    #context = null;
    #source = null;
    #analyser = null;
    #interval = null;
    #timeout = null;
    #url = null;
    #active = false;
    #destroyed = false;
    #session = 0;
    discardRecording = false;
    #blob = null;

    constructor(audioElement, {
        silenceMs = 1800,
        initialSilenceMs = 7000,
        maxDurationMs = 45000,
        threshold = 0.025
    } = {}) {
        if (!(audioElement instanceof HTMLAudioElement)) {
            throw new TypeError('Record requires an HTMLAudioElement');
        }
        this.#audio = audioElement;
        this.silenceMs = silenceMs;
        this.initialSilenceMs = initialSilenceMs;
        this.maxDurationMs = maxDurationMs;
        this.threshold = threshold;
    }

    get blob() {
        return this.#blob;
    }

    async start() {
        if (this.#destroyed || this.#active) return;
        this.#blob = null;
        this.#active = true;
        const session = ++this.#session;
        let stream;
        try {
            if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
                throw new Error('Microphone recording is not supported in this browser/context');
            }
            const discardRecording = this.discardRecording;

            stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            if (this.#destroyed || !this.#active || session !== this.#session) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            this.#stream = stream;

            // Skip initial microphone noise.
            await new Promise(resolve => setTimeout(resolve, 60));

            if (this.#destroyed || !this.#active || session !== this.#session) {
                this.#cleanupStream(stream);
                return;
            }

            const chunks = [];
            const recorder = new MediaRecorder(stream);
            this.#recorder = recorder;
            const mimeType = recorder.mimeType;

            recorder.addEventListener('dataavailable', event => {
                if (event.data.size > 0) chunks.push(event.data);
            });
           
            recorder.addEventListener('stop', async () => {
                this.#cleanupStream(stream);

                if (!discardRecording && !this.#destroyed && chunks.length && session === this.#session) {
                    let blob = new Blob(chunks, {
                        type: mimeType || chunks[0].type
                    });

                    try {
                        blob = await this.#trimAudioStart(blob, 30);
                    } catch (error) {
                        console.error('Record: audio trimming failed:', error);
                        return;
                    }

                    if (this.#destroyed || session !== this.#session) return;

                    this.#blob = blob;

                    if (this.#url) URL.revokeObjectURL(this.#url);

                    this.#url = URL.createObjectURL(blob);
                    this.#audio.src = this.#url;
                    this.#audio.style.display = 'block';
                    this.#audio.load();
                }
            });

            // Start recording before analysing amplitude.
            recorder.start();
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                this.#timeout = setTimeout(() => this.stop(), this.maxDurationMs);
                return;
            }
            this.#context = new AudioContextClass();
            await this.#context.resume();
            if (!this.#active || session !== this.#session) return;
            this.#source = this.#context.createMediaStreamSource(stream);
            this.#analyser = this.#context.createAnalyser();
            this.#analyser.fftSize = 2048;
            this.#source.connect(this.#analyser);

            const samples = new Uint8Array(this.#analyser.fftSize);
            const startedAt = performance.now();
            let lastSpeechAt = startedAt;
            let heardSpeech = false;

            this.#interval = setInterval(() => {
                if (!this.#active || !this.#analyser) return;
                this.#analyser.getByteTimeDomainData(samples);
                let sum = 0;
                for (let i = 0; i < samples.length; i++) {
                    const x = (samples[i] - 128) / 128;
                    sum += x * x;
                }
                const rms = Math.sqrt(sum / samples.length);
                const now = performance.now();
                if (rms >= this.threshold) {
                    heardSpeech = true;
                    lastSpeechAt = now;
                }
                if ((heardSpeech && now - lastSpeechAt >= this.silenceMs) ||
                    (!heardSpeech && now - startedAt >= this.initialSilenceMs) ||
                    now - startedAt >= this.maxDurationMs) {
                    this.stop();
                }
            }, 100);
        } catch (error) {
            console.error('Record: microphone recording failed:', error);
            this.stop();
            if (stream && stream !== this.#stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        }
    }

    stop() {
        this.#active = false;
        if (this.#interval !== null) clearInterval(this.#interval);
        if (this.#timeout !== null) clearTimeout(this.#timeout);
        this.#interval = null;
        this.#timeout = null;
        if (this.#recorder && this.#recorder.state !== 'inactive') {
            this.#recorder.stop();
        }
        if (this.#source) this.#source.disconnect();
        this.#source = null;
        this.#analyser = null;
        const context = this.#context;
        this.#context = null;
        if (context) context.close().catch(() => {});
        // MediaStream tracks are released after the last recorder event.
        // The fallback below covers cases where recording never started.
        if (!this.#recorder && this.#stream) this.#cleanupStream(this.#stream);
        this.#recorder = null;
    }

    #cleanupStream(stream) {
        stream.getTracks().forEach(track => track.stop());
        if (this.#stream === stream) this.#stream = null;
    }

    destroy() {
        this.#destroyed = true;
        this.#session++;
        this.stop();
        if (this.#stream) this.#cleanupStream(this.#stream);
        this.#audio.pause();
        this.#audio.removeAttribute('src');
        this.#audio.load();
        if (this.#url) URL.revokeObjectURL(this.#url);
        this.#url = null;
    }

    async #trimAudioStart(blob, milliseconds) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        const context = new AudioContextClass();

        try {
            const decoded = await context.decodeAudioData(
                await blob.arrayBuffer()
            );

            const sampleRate = decoded.sampleRate;
            const channels = decoded.numberOfChannels;

            const skipSamples = Math.round(
                sampleRate * milliseconds / 1000
            );

            const length = decoded.length - skipSamples;

            if (length <= 0) {
                throw new Error('Audio is too short to trim');
            }

            const dataSize = length * channels * 2;
            const buffer = new ArrayBuffer(44 + dataSize);
            const view = new DataView(buffer);

            const writeString = (offset, value) => {
                for (let i = 0; i < value.length; i++) {
                    view.setUint8(offset + i, value.charCodeAt(i));
                }
            };

            // WAV header.
            writeString(0, 'RIFF');
            view.setUint32(4, 36 + dataSize, true);
            writeString(8, 'WAVE');

            writeString(12, 'fmt ');
            view.setUint32(16, 16, true);
            view.setUint16(20, 1, true);
            view.setUint16(22, channels, true);
            view.setUint32(24, sampleRate, true);
            view.setUint32(28, sampleRate * channels * 2, true);
            view.setUint16(32, channels * 2, true);
            view.setUint16(34, 16, true);

            writeString(36, 'data');
            view.setUint32(40, dataSize, true);

            const channelData = [];

            for (let channel = 0; channel < channels; channel++) {
                channelData.push(decoded.getChannelData(channel));
            }

            // Copy samples, skipping the initial 30 ms.
            let offset = 44;

            for (let i = skipSamples; i < decoded.length; i++) {
                for (let channel = 0; channel < channels; channel++) {
                    const sample = Math.max(
                        -1,
                        Math.min(1, channelData[channel][i])
                    );

                    view.setInt16(
                        offset,
                        sample < 0
                            ? sample * 0x8000
                            : sample * 0x7fff,
                        true
                    );

                    offset += 2;
                }
            }

            return new Blob([buffer], { type: 'audio/wav' });

        } finally {
            await context.close().catch(() => {});
        }
    }
}