import { useEffect, useRef, useState } from 'react'
import { cabins } from './places'
import VisitUI from './VisitUI'
import { Html } from '@react-three/drei'
import {
  Sun,
  Sunset,
  Moon,
  Maximize,
  Minimize,
  ArrowDown,
  ArrowUp,
  Gauge,
  Mountain,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Orbit,
  Plus,
} from 'lucide-react'
import { stages, zones } from './route'
import { createAmbience } from './audio'
import Booking from './Booking'

export function Hotspots({ portal, visible, select, view }) {
  return (
    <>
      {visible &&
        zones.map(({ point, name }, index) => (
          <Html portal={portal} key={name} eps={0.4} center position={point} zIndexRange={[8, 5]}>
            <button className="hotspot" onClick={() => select(index)} aria-label={name}>
              <Plus strokeWidth={2.5} size={20} />
              <span className={index === 1 ? 'pool-label' : undefined}>{name}</span>
            </button>
          </Html>
        ))}
      {view?.zone === 2 &&
        view.place === null &&
        cabins.map(({ x, z }, i) => (
          <Html
            key={i}
            center
            portal={portal}
            position={[x, 3.47, z]}
            zIndexRange={[8, 5]}
            eps={0.35}
          >
            <button
              className="cabin-pin"
              aria-label={'Войти в беседку ' + (i + 1)}
              onClick={() => select(2, i)}
            >
              {i + 1}
            </button>
          </Html>
        ))}
    </>
  )
}

function AudioButton() {
  const [on, set] = useState(false)
  const sound = useRef()
  function toggle() {
    sound.current ??= createAmbience()
    sound.current.play(!on)
    set(!on)
  }
  useEffect(() => () => sound.current?.close(), [])
  return (
    <button className="audio flex items-center gap-3" onClick={toggle} aria-pressed={on}>
      <span className="bars" aria-hidden>
        {[6, 13, 20, 11, 17, 8, 5].map((n, i) => (
          <i key={n} style={{ height: n, animationDelay: -i * 0.27 + 's' }} />
        ))}
      </span>
      Звук {on ? 'вкл.' : 'выкл.'}
    </button>
  )
}

function FullscreenButton() {
  const [full, set] = useState(false)
  useEffect(() => {
    const change = () => set(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  if (!document.fullscreenEnabled) return null
  const Icon = full ? Minimize : Maximize
  return (
    <button
      className="expand glass"
      aria-label={full ? 'Выйти из полноэкранного режима' : 'На весь экран'}
      onClick={() =>
        full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      }
    >
      <Icon size={19} strokeWidth={1.7} />
    </button>
  )
}

function Header({ mode, setMode, go, view, visit }) {
  return (
    <header className="flex justify-between items-center">
      {view ? (
        <button
          className="glass park-back"
          onClick={() => visit(view.place == null ? null : view.zone)}
        >
          <ArrowLeft size={17} />
          {view.place === null ? 'К зонам' : ['К башне', 'К бассейну', 'К реке'][view.zone]}
        </button>
      ) : (
        <button
          className="wordmark flex items-center"
          onClick={() => go(0)}
          aria-label="AQUASPHERE — к началу"
        >
          <img src={import.meta.env.BASE_URL + 'wave.svg'} alt="" width="52" height="38" />
          AQUASPHERE
        </button>
      )}
      <div className="flex items-center gap-4">
        <div className="daylight glass flex" role="group" aria-label="Время суток">
          {['День', 'Закат', 'Ночь'].map((title, i) => {
            const Icon = [Sun, Sunset, Moon][i]
            return (
              <button
                key={title}
                aria-pressed={mode === i}
                aria-label={title}
                title={title}
                onClick={() => setMode(i)}
              >
                <Icon size={17} strokeWidth={1.9} />
                <span>{title}</span>
              </button>
            )
          })}
        </div>
        <FullscreenButton />
      </div>
    </header>
  )
}

function Instruments({ world }) {
  const speed = useRef(),
    height = useRef()
  useEffect(() => {
    const id = setInterval(() => {
      if (!speed.current || !height.current || world.speed == null) return
      const kmh = String(Math.round(world.speed))
      const metres = String(Math.round(world.height))
      if (speed.current.textContent !== kmh) speed.current.textContent = kmh
      if (height.current.textContent !== metres) height.current.textContent = metres
    }, 75)
    return () => clearInterval(id)
  }, [world])
  return (
    <div className="hud flex items-center">
      <div>
        <Gauge />
        <span>Скорость</span>
        <strong>
          <b ref={speed}>0</b> км/ч
        </strong>
      </div>
      <i />
      <div>
        <Mountain />
        <span>Высота</span>
        <strong>
          <b ref={height}>88</b> м
        </strong>
      </div>
    </div>
  )
}

export default function OverlayUI({
  world,
  stage,
  go,
  mode,
  setMode,
  view,
  visit,
  ride,
  changeRide,
}) {
  const ready = ride === 'ready'
  const riding = ride === 'playing' || ride === 'paused'
  const paused = ride === 'paused'
  return (
    <div className={'overlay stage-' + stage}>
      <div className="shade" />
      <Header {...{ mode, setMode, go, view, visit }} />
      {view ? (
        <VisitUI world={world} view={view} visit={visit} />
      ) : (
        <>
          {stage === 0 && (
            <section className="intro">
              <div className="headline">
                <div className="eyebrow">
                  <i />
                  Этап 01 <span>/ 04</span>
                </div>
                <h1>
                  Солнечный
                  <br />
                  <em>спуск</em>
                </h1>
              </div>
              {ready ? (
                <button className="ride-start" onClick={() => changeRide('playing')}>
                  <span>
                    <Play fill="currentColor" size={18} />
                  </span>
                  Спуск по трубе
                </button>
              ) : (
                <Instruments world={world} />
              )}
            </section>
          )}
          {stage === 1 && <h1 className="reveal">AQUASPHERE</h1>}
          {stage === 2 && <div className="explore">Выберите зону</div>}
          {stage === 3 && (
            <div className="booking" data-lenis-prevent>
              <Booking onRestart={() => go(0)} />
            </div>
          )}
          <nav className="steps" aria-label="Этапы тура">
            {stages.map(({ label, to }, i) => (
              <button
                onClick={() => go(to)}
                key={label}
                aria-current={i === stage ? 'step' : undefined}
                aria-label={'0' + (i + 1) + ' ' + label}
              >
                <span>{label}</span>
                <b>0{i + 1}</b>
                <i />
              </button>
            ))}
          </nav>
        </>
      )}
      <footer hidden={!!view} className="flex items-center justify-between">
        {riding ? (
          <>
            <button
              className="next ride-toggle flex items-center"
              onClick={() => changeRide(paused ? 'playing' : 'paused')}
            >
              <span>{paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}</span>
              {paused ? 'Продолжить' : 'Пауза'}
            </button>
            <button className="quick-visit glass ride-skip" onClick={() => go(stages[1].to)}>
              Пропустить
            </button>
          </>
        ) : (
          <button className="next flex items-center" onClick={() => go(stages[(stage + 1) % 4].to)}>
            <span>{ready ? <ArrowRight /> : stage === 3 ? <ArrowUp /> : <ArrowDown />}</span>
            {ready ? 'К парку' : stage === 3 ? 'В начало' : 'Листайте вниз'}
          </button>
        )}
        {!riding && stage < 2 && (
          <button
            className="quick-visit glass"
            aria-label="Осмотреть парк в 3D"
            onClick={() => go(stages[2].to)}
          >
            <Orbit size={18} />
            <span>Осмотр </span>360°
          </button>
        )}
        <AudioButton />
      </footer>
    </div>
  )
}
