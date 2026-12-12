let ctx,
  bus,
  wind,
  lp,
  hum,
  volume = 0.65;
export function volumeSet(v) {
  volume = v;
  if (bus) bus.gain.value = v * 0.7;
}
export function startSound() {
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = volume * 0.7;
    bus.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const a = buf.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    wind = ctx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.value = 0.13;
    wind.connect(lp).connect(g).connect(bus);
    wind.start();
    hum = ctx.createOscillator();
    hum.frequency.value = 46;
    let hg = ctx.createGain();
    hg.gain.value = 0.035;
    hum.connect(hg).connect(bus);
    hum.start();
  }
  ctx.resume().catch(() => {});
}
export function weatherSound(w) {
  if (lp) lp.frequency.setTargetAtTime(240 + w * 1500, ctx.currentTime, 0.5);
}
export function quiet() {
  ctx?.suspend().catch(() => {});
}
export function fx(f, end, d = 0.15, type = "sine", power = 0.23) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(
    Math.max(1, end),
    ctx.currentTime + d,
  );
  g.gain.setValueAtTime(power, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
  o.connect(g).connect(bus);
  o.start();
  o.stop(ctx.currentTime + d + 0.01);
  o.onended = () => {
    g.disconnect();
    o.disconnect();
  };
}

// Filter the storm buffer into short spatial sounds. All envelopes run on the
// audio clock so animation frame timing doesn't change their pitch or decay.
function noise(from, to, duration, power, pan = 0, delay = 0, resonance = 1.4) {
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = wind.buffer;
  const filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  const stereo = ctx.createStereoPanner(),
    at = ctx.currentTime + delay;
  stereo.pan.value = Math.max(-1, Math.min(1, pan));
  filter.type = "bandpass";
  filter.Q.value = resonance;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + duration);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(power, at + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  source.connect(filter).connect(gain).connect(stereo).connect(bus);
  source.start(at, Math.random() * 0.35);
  source.stop(at + duration);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
    stereo.disconnect();
  };
}
export function pulseSound(slot) {
  const tail = slot === 2 ? 0.68 : 0.29;
  noise(4500, 280, tail, 0.65, 0, 0, 0.8);
  noise(1800, 220, tail * 1.5, 0.14, -0.4, 0.066);
  fx(
    slot === 0 ? 970 : slot === 1 ? 185 : 138,
    42,
    tail * 0.62,
    "triangle",
    0.42,
  );
  fx(120, 29, tail, "sine", 0.36);
}
export function screech(pan, low = false) {
  const pitch = low ? 620 : 1750;
  noise(pitch * 0.5, pitch, 0.42, 0.55, pan, 0, 4);
  noise(pitch * 1.3, pitch * 0.23, 0.84, 0.68, pan, 0.13, 3);
  noise(3200, 460, 0.37, 0.32, pan, 0.23);
  fx(low ? 115 : 231, 44, 0.69, "sawtooth", 0.095);
}
export function clang(pan) {
  noise(1100, 144, 0.44, 0.65, pan);
  noise(2100, 1000, 0.42, 0.24, pan, 0.075, 6);
  fx(122, 44, 0.38, "triangle", 0.25);
}
export function rumble() {
  noise(540, 67, 2.35, 1.05, 0, 0, 0.7);
  noise(220, 63, 1.75, 0.7, 0.55, 0.41, 0.6);
  fx(82, 24, 1.3, "triangle", 0.25);
}
