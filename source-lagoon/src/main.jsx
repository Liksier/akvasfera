import { useState, useCallback, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { MathUtils, Vector3 } from 'three'
import { useFlight } from './CameraRig'
import Scene from './Scene'
import { neutral } from './inspection'
import { parseViewHash, viewHash } from './places'
import { stages } from './route'
import OverlayUI from './OverlayUI'
import '@fontsource-variable/unbounded'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import 'lenis/dist/lenis.css'
import './style.css'
import './visit.css'

function App() {
  const [world] = useState(() => ({
    progress: 0,
    target: 0,
    mode: 0,
    night: 0,
    view: null,
    lens: neutral(),
    tangent: new Vector3(),
    distance: 5,
    stage: 0,
  }))
  const [mode, setMode] = useState(0)
  const [stage, setStage] = useState(0)
  const [view, setView] = useState(null)
  const visit = useCallback(
    (zone, place = null, outside = false) => {
      const next = zone == null ? null : { zone, place, outside }
      if (next && !world.view) {
        world.returnProgress = world.stage === 2 ? world.progress : stages[2].to
        if (world.stage !== 2)
          world.scroll?.scrollTo(world.returnProgress * world.scroll.limit, {
            immediate: true,
            force: true,
          })
        world.scroll?.stop()
      } else if (!next && world.view) {
        const scroll = world.scroll
        scroll.start()
        scroll.resize()
        scroll.scrollTo(world.returnProgress * scroll.limit, { immediate: true })
      }
      world.view = next
      world.lens = neutral()
      setView(next)
      // Keep a shareable link without adding a history entry for every floor.
      if (location.protocol !== 'file:' && (next || parseViewHash(location.hash))) {
        const url = new URL(location.href)
        url.hash = next ? viewHash(next) : ''
        if (url.hash !== location.hash) history.replaceState(history.state, '', url)
      }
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
      // Only the fades need DOM updates during a flight.
      if (next > 1) return
      const style = document.documentElement.style
      style.setProperty('--intro', 1 - MathUtils.smoothstep(p, 0.018, 0.075))
      style.setProperty('--hud', 1 - MathUtils.smoothstep(p, 0.29, 0.345))
      style.setProperty(
        '--reveal',
        MathUtils.smoothstep(p, 0.35, 0.427) * (1 - MathUtils.smoothstep(p, 0.565, 0.65)),
      )
    },
    [world, changeMode],
  )
  const jump = useFlight(world, progress)
  useEffect(() => {
    const openLink = () => {
      const target = parseViewHash(location.hash)
      if (target) visit(target.zone, target.place, target.outside)
      else if (world.view) visit(null)
    }
    openLink()
    window.addEventListener('hashchange', openLink)
    return () => window.removeEventListener('hashchange', openLink)
  }, [world, visit])
  function go(to) {
    visit(null)
    jump(to)
  }
  return (
    <main id="route">
      <div className={view ? 'viewport inspecting' : 'viewport'}>
        <Scene world={world} hotspots={stage === 2 && !view} view={view} visit={visit} />
        <OverlayUI
          {...{ world, stage, go, mode, view, visit }}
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
