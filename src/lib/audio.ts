let context: AudioContext | null = null

export async function playPianoTone(midi: number, volume = 0.6, duration = 0.7) {
  context ??= new AudioContext()
  await context.resume()
  const now = context.currentTime
  const frequency = 440 * 2 ** ((midi - 69) / 12)
  const master = context.createGain()
  const fundamental = context.createOscillator()
  const overtone = context.createOscillator()
  const overtoneGain = context.createGain()

  fundamental.type = 'triangle'
  overtone.type = 'sine'
  fundamental.frequency.setValueAtTime(frequency, now)
  overtone.frequency.setValueAtTime(frequency * 2, now)
  overtoneGain.gain.setValueAtTime(0.18, now)

  master.gain.setValueAtTime(0.0001, now)
  master.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.32), now + 0.012)
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  fundamental.connect(master)
  overtone.connect(overtoneGain).connect(master)
  master.connect(context.destination)
  fundamental.start(now)
  overtone.start(now)
  fundamental.stop(now + duration)
  overtone.stop(now + duration)
}
