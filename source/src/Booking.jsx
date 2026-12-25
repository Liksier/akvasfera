import { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Minus,
  Plus,
  RotateCcw,
  Ticket,
} from 'lucide-react'
import './booking.css'

const tickets = [
  { id: 'adults', name: 'Взрослые', price: 2900 },
  { id: 'children', name: 'Дети', price: 1700 },
]
const storageKey = 'aquasphere.visit'
const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})
const dateLabel = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function localDate() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function readPlan() {
  const today = localDate()
  try {
    const plan = JSON.parse(localStorage.getItem(storageKey))
    if (
      plan?.date >= today &&
      Number.isFinite(Date.parse(plan.date)) &&
      plan.adults + plan.children > 0 &&
      tickets.every(({ id }) => Number.isInteger(plan[id]) && plan[id] >= 0 && plan[id] <= 99)
    ) {
      return plan
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }
  return { date: today, adults: 2, children: 0 }
}

export default function Booking({ onRestart }) {
  const [plan, setPlan] = useState(readPlan)
  const [result, setResult] = useState(null)
  const total = tickets.reduce((sum, { id, price }) => sum + plan[id] * price, 0)
  const update = (key, value) => setPlan((current) => ({ ...current, [key]: value }))

  function savePlan(event) {
    event.preventDefault()
    try {
      localStorage.setItem(storageKey, JSON.stringify(plan))
      setResult('План сохранён на устройстве')
    } catch {
      setResult('План доступен до обновления страницы')
    }
  }

  return (
    <form
      className="visit-card bg-white/10 border border-white/20 backdrop-blur-md"
      onSubmit={savePlan}
      aria-labelledby="visit-title"
    >
      <h2 id="visit-title" aria-live="polite">
        {result ? <Check /> : <Ticket />}
        {result ? 'План визита' : 'Билеты на день'}
      </h2>

      <label className="visit-date">
        <CalendarDays size={18} />
        Дата визита
        {!result && (
          <input
            type="date"
            aria-label="Дата визита"
            min={localDate()}
            value={plan.date}
            required
            onChange={(event) => update('date', event.target.value)}
          />
        )}
        <time dateTime={plan.date}>
          {plan.date ? dateLabel.format(new Date(plan.date)) : 'Выберите дату'}
        </time>
        {!result && <ChevronDown size={15} />}
      </label>

      {tickets.map(({ id, name, price }) => (
        <div className="visit-line" key={id}>
          <div>
            {name}
            <small>{rubles.format(price)}</small>
          </div>
          {result ? (
            <span>× {plan[id]}</span>
          ) : (
            <div className="visit-quantity" role="group" aria-label={name}>
              <button
                type="button"
                aria-label={`Уменьшить количество · ${name}`}
                onClick={() => update(id, plan[id] - 1)}
                disabled={!plan[id] || plan.adults + plan.children === 1}
              >
                <Minus size={16} />
              </button>
              <output>{plan[id]}</output>
              <button
                type="button"
                aria-label={`Увеличить количество · ${name}`}
                onClick={() => update(id, plan[id] + 1)}
                disabled={plan[id] === 99}
              >
                <Plus size={16} />
              </button>
            </div>
          )}
        </div>
      ))}

      <div className="visit-line visit-total">
        Итого <output>{rubles.format(total)}</output>
      </div>
      {result ? (
        <>
          <button type="button" className="visit-action" onClick={() => setResult(null)}>
            Изменить план
          </button>
          <button type="button" className="visit-restart" onClick={onRestart}>
            <RotateCcw size={15} /> Повторить полёт
          </button>
        </>
      ) : (
        <button type="submit" className="visit-action">
          Забронировать визит <ArrowRight size={19} />
        </button>
      )}
      <p role="status">
        {result && (
          <>
            {result}
            <br />
          </>
        )}
        Демо-режим без оплаты и реальной брони
      </p>
    </form>
  )
}
