import test from 'node:test'
import assert from 'node:assert/strict'
import {
  duration,
  ridePosition,
  rideStep,
  fromScroll,
  toScroll,
  followScroll,
} from './frameBudget.js'

test('a start-to-finish ride accelerates, crosses the tube exit and lands on the panorama', () => {
  assert.equal(ridePosition(0), 0)
  assert.equal(ridePosition(12), 0.35)
  assert.equal(ridePosition(duration), 0.5)
  assert.equal(ridePosition(duration + 1), 0.5)
  const h = 1 / 60
  assert.ok(ridePosition(h) < 0.000001)
  assert.ok(0.5 - ridePosition(duration - h) < 0.00001)
  for (let i = 1; i <= duration * 60; ++i) {
    const delta = ridePosition(i * h) - ridePosition((i - 1) * h)
    assert.ok(delta > 0 && delta < 0.0009)
  }
})

test('equal wall time gives the same position from 3 to 120 frames per second', () => {
  for (const fps of [3, 10, 15, 30, 60, 120]) {
    let time = 0
    for (let i = 0; i < 9 * fps; i++) time = rideStep(time, 1 / fps)
    assert.ok(Math.abs(ridePosition(time) - ridePosition(9)) < 1e-10)
  }
})

test('dropped frames still advance by real time and the last frame stops precisely', () => {
  assert.equal(rideStep(1, 0.5), 1.5)
  assert.equal(rideStep(1, 0), 1)
  assert.equal(rideStep(duration - 0.01, 0.04), duration)
})

test('the scroll range starts at the panorama and does not enter the slide', () => {
  assert.equal(fromScroll(0), 0.5)
  assert.equal(fromScroll(1), 1)
  for (const p of [0.5, 0.65, 0.74, 0.85, 1]) assert.equal(fromScroll(toScroll(p)), p)
  let p = 1
  for (let i = 0; i < 60; i++) p = followScroll(p, fromScroll(0), 1 / 60, true)
  assert.equal(p, 0.5)
  assert.equal(followScroll(0.5, 0.74, 0.01, false), 0.74)
})
