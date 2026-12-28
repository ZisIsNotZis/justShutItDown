import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
export async function captureAudio(p, frames) {
  // Use the same sound nodes and envelopes, but a simulation clock so
  // screenshots taken on a software GPU do not stretch the audio track.
  await p.addInitScript((frames) => {
    window.frameTime = 0
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, frames * 1920, 48000)
        window.mix = this
      }
      // A live context clamps start() to now. Offline rendering starts at
      // zero, so otherwise future cues play at unity gain before attack.
      createOscillator() {
        const osc = super.createOscillator()
        const start = osc.start.bind(osc)
        osc.start = (at = 0) => start(Math.max(this.currentTime, at))
        return osc
      }
      get currentTime() {
        return window.frameTime
      }
    }
  }, frames)
}
export async function renderAudio(p) {
  const data = await p.evaluate(async () => {
    const buffer = await window.mix.startRendering()
    const l = buffer.getChannelData(0),
      r = buffer.getChannelData(1)
    const pcm = new Float32Array(l.length * 2)
    for (let i = 0; i < l.length; i++) {
      pcm[2 * i] = l[i]
      pcm[2 * i + 1] = r[i]
    }
    return Array.from(pcm)
  })
  const peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  console.log('peak', peak)
  assert.ok(peak > 0.02 && peak < 1)
  return data
}
export function saveFilm(name, frames, data) {
  const folder = mkdtempSync(join(tmpdir(), 'melon-audio-'))
  const track = join(folder, 'shop.f32')
  writeFileSync(track, Buffer.from(Float32Array.from(data).buffer))
  try {
    const f = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '25',
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-f',
        'f32le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        track,
        '-c:a',
        'aac',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-crf',
        '18',
        name,
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(f.status, 0, f.stderr.toString())
  } finally {
    unlinkSync(track)
    rmdirSync(folder)
  }
}
