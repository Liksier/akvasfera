import { useState, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { MathUtils, Vector3 } from 'three'
import { useFlight } from './CameraRig'
import Scene from './Scene'
import OverlayUI from './OverlayUI'
import '@fontsource-variable/unbounded'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import 'lenis/dist/lenis.css'
import './style.css'

function App() {
  const [world] = useState(() => ({
    progress: 0,
    mode: 2,
    night: 1,
    selected: null,
    tangent: new Vector3(),
    distance: 5,
    stage: 0,
  }))
  const [mode, setMode] = useState(2)
  const [stage, setStage] = useState(0)
  const [selected, setSelected] = useState(null)
  const select = useCallback(
    (index) => {
      world.selected = index
      setSelected(index)
    },
    [world],
  )
  const changeMode = useCallback(
    (mode) => {
      world.mode = mode
      setMode(mode)
    },
    [world],
  )
  const progress = useCallback(
    (p) => {
      const next = p < 0.35 ? 0 : p < 0.65 ? 1 : p < 0.85 ? 2 : 3
      if (world.stage !== next) {
        if (next === 3) {
          world.previousMode = world.mode
          changeMode(1)
        } else if (world.stage === 3 && world.previousMode !== undefined) {
          changeMode(world.previousMode)
        }
        world.stage = next
        setStage(next)
      }
      if (world.selected !== null && (next !== 2 || Math.abs(world.openedAt - p) > 0.012)) select(null)
      const style = document.documentElement.style
      style.setProperty('--intro', 1 - MathUtils.smoothstep(p, 0.018, 0.075))
      style.setProperty('--hud', 1 - MathUtils.smoothstep(p, 0.29, 0.345))
      style.setProperty(
        '--reveal',
        MathUtils.smoothstep(p, 0.35, 0.427) * (1 - MathUtils.smoothstep(p, 0.565, 0.65)),
      )
    },
    [world, select, changeMode],
  )
  const jump = useFlight(world, progress)
  function go(to) {
    select(null)
    jump(to)
  }
  function openZone(index) {
    world.openedAt = world.progress
    select(index)
  }
  return (
    <main id="route">
      <div className="viewport">
        <Scene world={world} hotspots={stage === 2 && selected === null} select={openZone} />
        <OverlayUI
          {...{ world, stage, go, mode, selected, select }}
          setMode={(value) => {
            world.previousMode = undefined
            changeMode(value)
          }}
        />
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
