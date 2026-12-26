// Procedural surf from filtered stereo noise.
export function createAmbience() {
  const ctx = new AudioContext()
  const volume = ctx.createGain()
  volume.gain.value = 0
  volume.connect(ctx.destination)
  const noise = ctx.createBuffer(2, ctx.sampleRate * 5, ctx.sampleRate)
  for (let i = 0; i < 2; i++) {
    const channel = noise.getChannelData(i)
    for (let j = 0; j < channel.length; j++) channel[j] = 2 * Math.random() - 1
  }
  const wash = ctx.createBufferSource()
  wash.buffer = noise
  wash.loop = true
  const filter = ctx.createBiquadFilter()
  filter.frequency.value = 790
  wash.connect(filter).connect(volume)
  wash.start()
  const swell = ctx.createOscillator()
  const depth = ctx.createGain()
  swell.frequency.value = 0.18
  depth.gain.value = 340
  swell.connect(depth).connect(filter.frequency)
  swell.start()
  return {
    play(enabled) {
      ctx.resume()
      volume.gain.setTargetAtTime(enabled ? 0.34 : 0, ctx.currentTime, 0.17)
    },
    close() {
      ctx.close()
    },
  }
}
