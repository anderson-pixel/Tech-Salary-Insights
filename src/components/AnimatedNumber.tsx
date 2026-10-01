import { useEffect, useRef, useState } from 'react'

interface AnimatedNumberProps {
  value: number
  format: (value: number) => string
  duration?: number
  className?: string
}

export function AnimatedNumber({ value, format, duration = 620, className }: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value)
  const previous = useRef(value)
  const frame = useRef<number | null>(null)

  useEffect(() => {
    const from = previous.current
    const to = value
    previous.current = value

    if (!Number.isFinite(from) || !Number.isFinite(to) || from === to || duration <= 0) {
      setDisplay(to)
      return
    }

    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      setDisplay(from + (to - from) * eased)
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick)
      }
    }
    frame.current = requestAnimationFrame(tick)
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [value, duration])

  return <span className={className}>{format(display)}</span>
}
