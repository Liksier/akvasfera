import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Building2,
  Orbit,
  ChevronLeft,
  ChevronRight,
  Info,
  Eye,
  Armchair,
  Plus,
  Minus,
  RotateCcw,
  Move,
  Waves,
  House,
} from 'lucide-react'
import { zones } from './route'
import { places, firstPlace } from './places'
import { neutral, zoomLens } from './inspection'

const enter = ['Войти в башню', 'Спуститься к воде', 'Войти в беседку']
const two = (n) => String(n).padStart(2, '0')
export default function VisitUI({ world, view, visit }) {
  const { zone, place, outside } = view
  const [details, setDetails] = useState(false)
  const info = zones[zone],
    items = places[zone],
    inside = place !== null
  const title = !inside ? info.name : zone === 2 ? 'Беседка ' + two(place + 1) : items[place].name
  const tag = !inside
    ? 'Осмотр 360°'
    : zone === 0
      ? 'Этаж ' + two(place + 1)
      : zone === 1
        ? 'Волновой бассейн'
        : 'Ленивая река'
  const Mark = inside ? [Building2, Waves, House][zone] : Orbit
  const change = (i) => visit(zone, (i + items.length) % items.length, outside)
  useEffect(() => {
    const keyboard = (e) => {
      if (e.key === 'Escape') {
        if (details) setDetails(false)
        else visit(inside ? zone : null)
      }
      if (inside && /^[1-6]$/.test(e.key) && +e.key <= items.length) change(+e.key - 1)
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  return (
    <>
      <div key={zone + '-' + place + '-' + outside} className="view-fade" />
      <div className="rotate-tip">
        <Move size={16} />
        Потяните, чтобы осмотреться
      </div>
      <div className="lens-tools glass">
        <button onClick={() => zoomLens(world, 1.2)} aria-label="Приблизить">
          <Plus />
        </button>
        <button
          onClick={() => {
            world.lens = neutral()
          }}
          aria-label="Сбросить ракурс"
        >
          <RotateCcw />
        </button>
        <button onClick={() => zoomLens(world, 1 / 1.2)} aria-label="Отдалить">
          <Minus />
        </button>
      </div>
      <section
        className={'visit-nav glass' + (inside ? ' inside' : '')}
        aria-label="Управление осмотром"
      >
        {!inside && details && (
          <div className="area-info">
            <p>{info.description}</p>
            <dl>
              {info.length && (
                <div>
                  <dt>Длина {zone === 0 ? 'горки' : 'реки'}</dt>
                  <dd>{info.length} м</dd>
                </div>
              )}
              <div>
                <dt>Вода</dt>
                <dd>{info.temp} °C</dd>
              </div>
              <div>
                <dt>Глубина</dt>
                <dd>{info.depth} м</dd>
              </div>
            </dl>
          </div>
        )}
        <div className="place-row">
          <div aria-live="polite">
            <small>
              <Mark size={15} />
              {tag}
            </small>
            <h2>{title}</h2>
          </div>
          {!inside ? (
            <button
              className="visit-info"
              aria-expanded={details}
              aria-label="О зоне"
              onClick={() => setDetails(!details)}
            >
              <Info size={19} />
            </button>
          ) : (
            zone !== 1 && (
              <button className="view-toggle" onClick={() => visit(zone, place, !outside)}>
                {outside ? <Armchair /> : <Eye />}
                {outside ? 'Интерьер' : zone === 0 ? 'Вид из окна' : 'Вид наружу'}
              </button>
            )
          )}
        </div>
        {inside ? (
          <div className={zone === 1 ? 'place-switch pool-switch' : 'place-switch'}>
            <button aria-label="Назад по списку" onClick={() => change(place - 1)}>
              <ChevronLeft />
            </button>
            {items.map((item, i) => (
              <button
                key={i}
                onClick={() => change(i)}
                aria-pressed={i === place}
                aria-label={
                  zone === 0
                    ? 'Этаж ' + (i + 1) + ' · ' + item.name
                    : zone === 2
                      ? 'Беседка ' + (i + 1)
                      : item.name
                }
              >
                {zone === 1 ? ['Вода', 'Шезлонг', 'Фонтан'][i] : i + 1}
              </button>
            ))}
            <button aria-label="Далее по списку" onClick={() => change(place + 1)}>
              <ChevronRight />
            </button>
          </div>
        ) : (
          <button
            className="enter-place"
            onClick={() => {
              setDetails(false)
              visit(zone, firstPlace[zone])
            }}
          >
            {enter[zone]}
            <ArrowUpRight size={20} />
          </button>
        )}
      </section>
    </>
  )
}
