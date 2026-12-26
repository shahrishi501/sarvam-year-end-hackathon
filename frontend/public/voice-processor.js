// 200 ms of mono 16 kHz PCM per upload.
class VoiceProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Int16Array(3200);
    this.offset = 0;
    this.port.onmessage = () => {
      this.port.postMessage(this.samples.slice(0, this.offset));
      this.port.postMessage(null);
      this.finished = true;
    };
  }
  process(inputs) {
    if (this.finished) return false;
    for (const sample of inputs[0]?.[0] || []) {
      this.samples[this.offset++] = Math.max(-1, Math.min(1, sample)) * 32767;
      if (this.offset === this.samples.length) {
        this.port.postMessage(this.samples);
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor("voice-processor", VoiceProcessor);
