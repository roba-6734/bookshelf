/**
 * Background sound for reading, made in the browser: no recordings, nothing
 * downloaded. Both sounds are shaped noise.
 *
 *   rain       a soft hiss of steady rain, a low wash under it, and drops
 *              landing here and there at random pitches
 *   fireplace  a low roar that breathes slowly, with small crackles and the
 *              odd pop
 *
 * Nothing plays until it is asked for; sounds fade in and out.
 */
export type Ambience = 'rain' | 'fire';

const FADE_IN = 2.5;
const FADE_OUT = 1.2;
const LEVEL = 0.8; // about -26 dBFS: quiet under a voice, audible on a phone speaker

/** A few seconds of noise to loop: white, pink (softer) or brown (deep). */
function noise(ctx: BaseAudioContext, colour: 'white' | 'pink' | 'brown', seconds = 5): AudioBuffer {
  const buffer = ctx.createBuffer(2, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      if (colour === 'white') data[i] = w;
      else if (colour === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        data[i] = last * 3.5;
      } else {
        // Paul Kellet's pink noise filter
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    }
    // join the loop's ends so it doesn't click
    const fade = Math.min(2048, data.length / 4);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = data[i]! * t + data[data.length - fade + i]! * (1 - t);
    }
  }
  return buffer;
}

function loop(ctx: BaseAudioContext, buffer: AudioBuffer, ...chain: AudioNode[]): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  // start each layer at a different place in the loop
  src.loopStart = 0;
  let node: AudioNode = src;
  for (const next of chain) node = node.connect(next);
  src.start(ctx.currentTime, Math.random() * buffer.duration);
  return src;
}

const filter = (ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, Q = 0.7) =>
  new BiquadFilterNode(ctx, { type, frequency, Q });
const gain = (ctx: BaseAudioContext, value: number) => new GainNode(ctx, { gain: value });

interface Layer {
  stop(): void;
}

/** Short bursts of noise at random moments: rain drops or fire crackles. */
function scatter(
  ctx: BaseAudioContext,
  out: AudioNode,
  burst: AudioBuffer,
  next: () => { wait: number; pitch: number; level: number; length: number; pan: number },
  until = Infinity,
): Layer {
  let t = ctx.currentTime + 0.1;
  let timer: ReturnType<typeof setInterval> | undefined;
  const plan = (horizon: number) => {
    while (t < horizon && t < until) {
      const d = next();
      const src = new AudioBufferSourceNode(ctx, { buffer: burst });
      const band = filter(ctx, 'bandpass', d.pitch, 6);
      const env = gain(ctx, 0);
      const pan = new StereoPannerNode(ctx, { pan: d.pan });
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(d.level, t + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, t + d.length);
      src.connect(band).connect(env).connect(pan).connect(out);
      src.start(t, Math.random() * (burst.duration - 0.2), d.length + 0.02);
      t += d.wait;
    }
  };
  if (until === Infinity) {
    // schedule a little ahead, so a busy page doesn't make gaps
    plan(ctx.currentTime + 0.4);
    timer = setInterval(() => plan(ctx.currentTime + 0.4), 150);
  } else plan(until);
  return { stop: () => clearInterval(timer) };
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Builds a sound into `out`. `until` renders a fixed stretch (for tests). */
export function build(ctx: BaseAudioContext, kind: Ambience, out: AudioNode, until = Infinity): Layer {
  const sources: AudioScheduledSourceNode[] = [];
  const layers: Layer[] = [];
  if (kind === 'rain') {
    sources.push(loop(ctx, noise(ctx, 'pink'), filter(ctx, 'highpass', 500), filter(ctx, 'lowpass', 6500), gain(ctx, 0.32), out));
    sources.push(loop(ctx, noise(ctx, 'brown'), filter(ctx, 'lowpass', 420), gain(ctx, 0.12), out));
    layers.push(
      scatter(
        ctx,
        out,
        noise(ctx, 'white', 1),
        () => ({ wait: rand(0.012, 0.09), pitch: rand(1800, 5200), level: rand(0.02, 0.09), length: rand(0.012, 0.035), pan: rand(-0.8, 0.8) }),
        until,
      ),
    );
  } else {
    // the roar breathes: a slow wobble on its level
    const roar = gain(ctx, 0.4);
    const breath = new OscillatorNode(ctx, { frequency: 0.13 });
    const depth = gain(ctx, 0.12);
    breath.connect(depth).connect(roar.gain);
    breath.start();
    sources.push(breath);
    sources.push(loop(ctx, noise(ctx, 'brown'), filter(ctx, 'lowpass', 260), roar, out));
    layers.push(
      scatter(
        ctx,
        out,
        noise(ctx, 'white', 1),
        () => {
          const pop = Math.random() < 0.06;
          return {
            wait: Math.random() < 0.25 ? rand(0.01, 0.04) : rand(0.08, 0.5),
            pitch: pop ? rand(500, 1200) : rand(1500, 4500),
            level: pop ? rand(0.25, 0.45) : rand(0.04, 0.18),
            length: pop ? rand(0.03, 0.06) : rand(0.004, 0.014),
            pan: rand(-0.4, 0.4),
          };
        },
        until,
      ),
    );
  }
  return {
    stop() {
      for (const l of layers) l.stop();
      for (const s of sources) {
        try {
          s.stop();
        } catch {
          // already stopped
        }
      }
    },
  };
}

/* ---- the one player the app uses ---- */

let ctx: AudioContext | null = null;
let playing: { kind: Ambience; master: GainNode; layer: Layer } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const ambience = {
  current: (): Ambience | null => playing?.kind ?? null,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** Starts a sound (fading out the other one), or stops it if it's playing. */
  toggle(kind: Ambience) {
    if (playing?.kind === kind) this.stop();
    else this.play(kind);
  },
  play(kind: Ambience) {
    ctx ??= new AudioContext();
    void ctx.resume();
    this.stop();
    const master = gain(ctx, 0);
    master.connect(ctx.destination);
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(LEVEL, ctx.currentTime + FADE_IN);
    playing = { kind, master, layer: build(ctx, kind, master) };
    emit();
  },
  stop() {
    if (!playing || !ctx) return;
    const { master, layer } = playing;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0, t + FADE_OUT);
    setTimeout(() => {
      layer.stop();
      master.disconnect();
    }, FADE_OUT * 1000 + 100);
    playing = null;
    emit();
  },
};
