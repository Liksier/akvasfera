import { useState, useCallback, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { MathUtils, Vector3 } from 'three'
import { useFlight } from './CameraRig'
import Scene from './Scene'
import { neutral } from './inspection'
import { parseViewHash, viewHash } from './places'
import { stages } from './route'
import { panorama, toScroll } from './frameBudget'
import OverlayUI from './OverlayUI'
import '@fontsource-variable/unbounded'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import 'lenis/dist/lenis.css'
import './style.css'
import './visit.css'
import './ride.css'

function App() {
  const [world] = useState(() => ({
    progress: 0,
    target: 0,
    ride: 'ready',
    rideTime: 0,
    mode: 2,
    night: 1,
    view: null,
    lens: neutral(),
    tangent: new Vector3(),
    distance: 5,
    stage: 0,
  }))
  const [mode, setMode] = useState(2)
  const [stage, setStage] = useState(0)
  const [view, setView] = useState(null)
  const [ride, setRide] = useState('ready')
  const changeRide = useCallback(
    (next) => {
      const scroll = world.scroll
      world.ride = next
      if (next === 'ready') {
        world.rideTime = 0
        world.target = 0
        scroll.scrollTo(0, { immediate: true, force: true })
        scroll.stop()
      } else if (next === 'tour') {
        world.target = panorama
        world.snap = true
        scroll.start()
        scroll.resize()
      }
      setRide(next)
    },
    [world],
  )
  const visit = useCallback(
    (zone, place = null, outside = false) => {
      const next = zone == null ? null : { zone, place, outside }
      if (next && !world.view) {
        if (world.ride !== 'tour') changeRide('tour')
        world.returnProgress = world.stage === 2 ? world.progress : stages[2].to
        if (world.stage !== 2)
          world.scroll?.scrollTo(toScroll(world.returnProgress) * world.scroll.limit, {
            immediate: true,
            force: true,
          })
        world.scroll?.stop()
      } else if (!next && world.view) {
        const scroll = world.scroll
        scroll.start()
        scroll.resize()
        world.target = world.returnProgress
        scroll.scrollTo(toScroll(world.returnProgress) * scroll.limit, { immediate: true })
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
    [world, changeRide],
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
  const jump = useFlight(world, progress, changeRide)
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
          {...{ world, stage, go, mode, view, visit, ride, changeRide }}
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
