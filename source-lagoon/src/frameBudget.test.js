import test from 'node:test'
import assert from 'node:assert/strict'
import { renderScale, qualityMeter, followScroll } from './frameBudget.js'

test('limits render pixels on dense phones, tablets and desktop monitors in both orientations', () => {
  assert.equal(renderScale(440, 956, 3, true, 2), 1.25)
  assert.equal(renderScale(390, 844, 2, true, 1), 1)
  for (const [w, h, touch] of [
    [440, 956, true],
    [1024, 1366, true],
    [3840, 2160, false],
  ]) {
    let last = 0
    for (const tier of [0, 1, 2, 3]) {
      const scale = renderScale(w, h, 3, touch, tier)
      assert.equal(scale, renderScale(h, w, 3, touch, tier))
      assert.ok(scale > 0 && scale >= last)
      assert.ok(w * h * scale * scale <= 2400000)
      assert.ok(renderScale(w, h, 1, touch, tier) <= 1)
      last = scale
    }
  }
})

test('isolated stalls do not lower detail, sustained load does, recovery is gradual', () => {
  const sample = qualityMeter(2)
  const feed = (n, ms) => Array.from({ length: n }, () => sample(ms)).at(-1)
  sample(140)
  assert.equal(feed(58, 16), 2)
  assert.equal(feed(25, 40), 1)
  assert.equal(feed(25, 40), 0)
  assert.equal(feed(25, 40), 0)
  assert.equal(feed(4 * 63, 16), 0)
  assert.equal(feed(63, 16), 1)
  assert.equal(feed(15 * 63, 16), 3)
})

test('idle and background intervals reset sampling, preserving the current tier', () => {
  const sample = qualityMeter(2)
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 20; i++) assert.equal(sample(40), 2)
    assert.equal(sample(j % 2 ? 0 : 900), 2)
  }
})

test('touch motion is time-based, converges without overshooting and leaves desktop scroll alone', () => {
  const follow = (fps) => {
    let p = 0
    for (let i = 0; i < fps / 5; i++) p = followScroll(p, 0.32, 1 / fps, true)
    return p
  }
  assert.ok(Math.abs(follow(30) - follow(120)) < 1e-8)
  assert.ok(follow(60) > 0.3 && follow(60) < 0.32)
  assert.equal(followScroll(0, 0.74, 0.02, false), 0.74)
  let p = 0.95
  for (let i = 0; i < 60; i++) p = followScroll(p, 0.02, 1 / 60, true)
  assert.equal(p, 0.02)
})
