import { motion, useAnimate, useSpring } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'

function polarToCartesian(cx, cy, r, angle) {
  const rad = (angle - 90) * Math.PI / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

// Filled sector path from center → arc → back to center
function describeSector(cx, cy, r, start, end) {
  const startPt = polarToCartesian(cx, cy, r, end)
  const endPt = polarToCartesian(cx, cy, r, start)
  const largeArcFlag = end - start <= 180 ? '0' : '1'
  return `M ${cx} ${cy} L ${startPt.x} ${startPt.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${endPt.x} ${endPt.y} Z`
}

function AnimatedSegment({ cx, cy, r, startAngle, endAngle, prevStart, prevEnd, color, idx, hoverIdx, onMove, onEnter, onLeave, mid, seg }) {
  const [scope, animate] = useAnimate()
  const startAnim = useSpring(prevStart, { stiffness: 200, damping: 25 })
  const endAnim = useSpring(prevEnd, { stiffness: 200, damping: 25 })
  
  useEffect(() => {
    startAnim.set(startAngle)
    endAnim.set(endAngle)
  }, [startAngle, endAngle, startAnim, endAnim])

  useEffect(() => {
    const unsubscribeStart = startAnim.on('change', (latest) => {
      const end = endAnim.get()
      const path = describeSector(cx, cy, r, latest, end)
      if (scope.current) {
        scope.current.setAttribute('d', path)
      }
    })
    const unsubscribeEnd = endAnim.on('change', (latest) => {
      const start = startAnim.get()
      const path = describeSector(cx, cy, r, start, latest)
      if (scope.current) {
        scope.current.setAttribute('d', path)
      }
    })
    return () => {
      unsubscribeStart()
      unsubscribeEnd()
    }
  }, [cx, cy, r, startAnim, endAnim, scope])

  const POP = hoverIdx === idx ? 12 : 0
  const rad = (mid - 90) * Math.PI / 180
  const dx = Math.cos(rad) * POP
  const dy = Math.sin(rad) * POP

  return (
    <motion.path
      ref={scope}
      d={describeSector(cx, cy, r, prevStart, prevEnd)}
      fill={color}
      animate={{ translateX: dx, translateY: dy }}
      transition={{ type: 'spring', stiffness: 200, damping: 25 }}
      onPointerMove={(e) => onMove(e, seg)}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.06}
    />
  )
}

export default function PieChart({ items, size = 260 }) {
  const total = Math.max(1, items.reduce((s, i) => s + i.value, 0))
  const cx = size / 2
  const cy = size / 2
  const r = size / 2 - 6
  const [hoverIdx, setHoverIdx] = useState(-1)
  const [tooltip, setTooltip] = useState({ show: false, x: 0, y: 0, text: '' })
  const svgRef = useRef(null)
  const prevValues = useRef(items.map(i => i.value))

  useEffect(() => {
    prevValues.current = items.map(i => i.value)
  }, [items])

  const segments = useMemo(() => {
    let acc = 0
    return items.map((i, idx) => {
      const startAngle = (acc / total) * 360
      acc += i.value
      const endAngle = (acc / total) * 360
      const mid = (startAngle + endAngle) / 2
      
      // Calculate previous angles for smooth animation
      let prevAcc = 0
      for (let j = 0; j < idx; j++) {
        prevAcc += prevValues.current[j] ?? 0
      }
      const prevStart = (prevAcc / total) * 360
      const prevEnd = ((prevAcc + (prevValues.current[idx] ?? 0)) / total) * 360
      
      return { ...i, startAngle, endAngle, mid, prevStart, prevEnd }
    })
  }, [items, total])

  const onMove = (e, seg) => {
    const pct = Math.round((seg.value / total) * 100)
    const rect = svgRef.current?.getBoundingClientRect()
    const x = (e.clientX ?? 0) - (rect?.left ?? 0)
    const y = (e.clientY ?? 0) - (rect?.top ?? 0)
    setTooltip({ show: true, x, y, text: `${seg.label}: ${seg.value} (${pct}%)` })
  }

  const onLeave = () => setTooltip({ show: false, x: 0, y: 0, text: '' })

  return (
    <div className="pie-wrap">
      <svg ref={svgRef} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="pie-svg">
        {segments.map((seg, idx) => (
          <AnimatedSegment
            key={idx}
            cx={cx}
            cy={cy}
            r={r}
            startAngle={seg.startAngle}
            endAngle={seg.endAngle}
            prevStart={seg.prevStart}
            prevEnd={seg.prevEnd}
            color={seg.color}
            idx={idx}
            hoverIdx={hoverIdx}
            onMove={onMove}
            onEnter={() => setHoverIdx(idx)}
            onLeave={() => { setHoverIdx(-1); onLeave() }}
            mid={seg.mid}
            seg={seg}
          />
        ))}

        {tooltip.show && (
          <foreignObject x={Math.max(0, tooltip.x - 80)} y={Math.max(0, tooltip.y - 48)} width="160" height="40">
            <div className="pie-tooltip">{tooltip.text}</div>
          </foreignObject>
        )}
      </svg>
      <div className="pie-legend">
        {items.map((i, idx) => (
          <div key={idx} className="pie-legend-row">
            <span className="pie-dot" style={{ background: i.color }} />
            <span className="pie-name">{i.label}</span>
            <span className="pie-pct">{Math.round((i.value / total) * 100)}%</span>
            <span className="pie-count">{i.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}


