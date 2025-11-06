import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { api } from '../services/api'
import PieChart from './PieChart'

export default function Kanban() {
  return (
    <div className="kanban-root">
      <Board />
    </div>
  )
}

function Board() {
  const [cards, setCards] = useState([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const res = await api.get('/todos')
      const list = (res.data.content ?? res.data).map(t => ({
        id: String(t.id),
        title: t.title,
        column: t.status || 'backlog',
        dueDate: t.dueDate || null
      }))
      if (mounted) setCards(list)
    })()
    return () => { mounted = false }
  }, [])

  return (
    <>
      <div className="kanban-board">
        <Column title="Backlog" column="backlog" headingClass="muted" cards={cards} setCards={setCards} />
        <Column title="TODO" column="todo" headingClass="yellow" cards={cards} setCards={setCards} />
        <Column title="In progress" column="doing" headingClass="blue" cards={cards} setCards={setCards} />
        <Column title="Complete" column="done" headingClass="green" cards={cards} setCards={setCards} />
        <BurnBarrel setCards={setCards} />
      </div>
      <ChartArea cards={cards} />
    </>
  )
}

function ChartArea({ cards }) {
  const counts = {
    backlog: cards.filter(c=>c.column==='backlog').length,
    todo: cards.filter(c=>c.column==='todo').length,
    doing: cards.filter(c=>c.column==='doing').length,
    done: cards.filter(c=>c.column==='done').length
  }
  const items = [
    { label: 'Backlog', value: counts.backlog, color: '#ef4444' },
    { label: 'TODO', value: counts.todo, color: '#3b82f6' },
    { label: 'In progress', value: counts.doing, color: '#f59e0b' },
    { label: 'Completed', value: counts.done, color: '#22c55e' }
  ]
  return (
    <div className="kanban-chart">
      <h3 className="kanban-chart-title">Task distribution</h3>
      <PieChart items={items} />
    </div>
  )
}

function Column({ title, headingClass, cards, column, setCards }) {
  const [active, setActive] = useState(false)

  const handleDragStart = (e, card) => {
    e.dataTransfer.setData('cardId', card.id)
  }

  const handleDragEnd = async (e) => {
    const cardId = e.dataTransfer.getData('cardId')
    setActive(false)
    clearHighlights()
    const indicators = getIndicators()
    const { element } = getNearestIndicator(e, indicators)
    const before = element.dataset.before || '-1'

    if (before !== cardId) {
      let copy = [...cards]
      let cardToTransfer = copy.find(c => c.id === cardId)
      if (!cardToTransfer) return
      const newColumn = column
      cardToTransfer = { ...cardToTransfer, column: newColumn }
      copy = copy.filter(c => c.id !== cardId)
      const moveToBack = before === '-1'
      if (moveToBack) {
        copy.push(cardToTransfer)
      } else {
        const insertAtIndex = copy.findIndex(el => el.id === before)
        if (insertAtIndex === undefined) return
        copy.splice(insertAtIndex, 0, cardToTransfer)
      }
      setCards(copy)

      // Persist status change if column changed
      try {
        await api.put(`/todos/${cardToTransfer.id}`, { title: cardToTransfer.title, description: '', completed: false, status: newColumn })
      } catch {}
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    highlightIndicator(e)
    setActive(true)
  }

  const clearHighlights = (els) => {
    const indicators = els || getIndicators()
    indicators.forEach(i => { i.style.opacity = '0' })
  }

  const highlightIndicator = (e) => {
    const indicators = getIndicators()
    clearHighlights(indicators)
    const el = getNearestIndicator(e, indicators)
    el.element.style.opacity = '1'
  }

  const getNearestIndicator = (e, indicators) => {
    const DISTANCE_OFFSET = 50
    const el = indicators.reduce((closest, child) => {
      const box = child.getBoundingClientRect()
      const offset = e.clientY - (box.top + DISTANCE_OFFSET)
      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child }
      } else {
        return closest
      }
    }, { offset: Number.NEGATIVE_INFINITY, element: indicators[indicators.length - 1] })
    return el
  }

  const getIndicators = () => Array.from(document.querySelectorAll(`[data-column="${column}"]`))

  const handleDragLeave = () => { clearHighlights(); setActive(false) }

  const filtered = cards.filter(c => c.column === column)

  return (
    <div className="kanban-col">
      <div className="kanban-col-head">
        <h3 className={`kanban-col-title ${headingClass}`}>{title}</h3>
        <span className="kanban-col-count">{filtered.length}</span>
      </div>
      <div className={active ? 'kanban-col-body active' : 'kanban-col-body'}
           onDrop={handleDragEnd}
           onDragOver={handleDragOver}
           onDragLeave={handleDragLeave}>
        {filtered.map(c => (
          <Card key={c.id} {...c} handleDragStart={handleDragStart} setCards={setCards} />
        ))}
        <DropIndicator beforeId={null} column={column} />
        <AddCard column={column} setCards={setCards} />
      </div>
    </div>
  )
}

function Card({ title, id, column, handleDragStart, dueDate, setCards }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(title)
  const [due, setDue] = useState(dueDate || '')

  async function saveEdit(e) {
    e.preventDefault()
    const payload = { title: text.trim() || title, description: '', completed: false, status: column, dueDate: due || null }
    try {
      await api.put(`/todos/${id}`, payload)
      // update local board state so dueDate and title render immediately
      setCards(prev => prev.map(c => c.id === String(id) ? { ...c, title: payload.title, dueDate: payload.dueDate } : c))
    } catch {}
    setEditing(false)
  }

  function cancelEdit() {
    setText(title)
    setDue(dueDate || '')
    setEditing(false)
  }

  return (
    <>
      <DropIndicator beforeId={id} column={column} />
      <motion.div layout layoutId={id} draggable={!editing}
                  onDragStart={(e) => !editing && handleDragStart(e, { title, id, column })}
                  className="kanban-card">
        {editing ? (
          <form onSubmit={saveEdit} className="kanban-edit-form">
            <input className="kanban-edit-input" value={text} onChange={e=>setText(e.target.value)} />
            <input type="date" className="kanban-edit-date" value={due} onChange={e=>setDue(e.target.value)} />
            <div className="kanban-add-actions">
              <button type="button" className="ghost" onClick={cancelEdit}>Cancel</button>
              <button type="submit" className="primary">Save</button>
            </div>
          </form>
        ) : (
          <>
            <div className="kanban-card-row">
              <p className="kanban-card-title">{title}</p>
              <button type="button" className="kanban-edit-btn" onClick={()=>setEditing(true)}>✎</button>
            </div>
            {(dueDate !== null && dueDate !== '') && (
              <p className="kanban-card-date">Due: {new Date(dueDate).toLocaleDateString()}</p>
            )}
          </>
        )}
      </motion.div>
    </>
  )
}

function DropIndicator({ beforeId, column }) {
  return (
    <div data-before={beforeId || '-1'} data-column={column} className="kanban-drop" />
  )
}

function BurnBarrel({ setCards }) {
  const [active, setActive] = useState(false)
  const handleDragOver = (e) => { e.preventDefault(); setActive(true) }
  const handleDragLeave = () => setActive(false)
  const handleDrop = async (e) => {
    const cardId = e.dataTransfer.getData('cardId')
    setCards(pv => pv.filter(c => c.id !== cardId))
    setActive(false)
    try { await api.delete(`/todos/${cardId}`) } catch {}
  }
  return (
    <div onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave}
         className={active ? 'kanban-bin active' : 'kanban-bin'}>
      {active ? '🔥' : '🗑️'}
    </div>
  )
}

function AddCard({ column, setCards }) {
  const [text, setText] = useState('')
  const [adding, setAdding] = useState(false)
  const [due, setDue] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    try {
      const res = await api.post('/todos', { title: text.trim(), description: '', completed: false, status: column, dueDate: due || null })
      const created = res.data
      const newCard = { column, title: created.title, id: String(created.id), dueDate: created.dueDate || due || null }
      setCards(pv => [newCard, ...pv])
      setText('')
      setDue('')
      setAdding(false)
    } catch {}
  }

  return (
    <>
      {adding ? (
        <motion.form layout onSubmit={handleSubmit} className="kanban-add-form">
          <textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Add new task..." autoFocus />
          <input type="date" value={due} onChange={e=>setDue(e.target.value)} className="kanban-date-input" />
          <div className="kanban-add-actions">
            <button type="button" onClick={() => setAdding(false)} className="ghost">Close</button>
            <button type="submit" className="primary">Add</button>
          </div>
        </motion.form>
      ) : (
        <motion.button layout onClick={() => setAdding(true)} className="kanban-add-btn">Add card +</motion.button>
      )}
    </>
  )
}

const DEFAULT_CARDS = [
  { title: 'Look into render bug in dashboard', id: '1', column: 'backlog' },
  { title: 'SOX compliance checklist', id: '2', column: 'backlog' },
  { title: '[SPIKE] Migrate to Azure', id: '3', column: 'backlog' },
  { title: 'Document Notifications service', id: '4', column: 'backlog' },
  { title: 'Research DB options for new microservice', id: '5', column: 'todo' },
  { title: 'Postmortem for outage', id: '6', column: 'todo' },
  { title: 'Sync with product on Q3 roadmap', id: '7', column: 'todo' },
  { title: 'Refactor context providers to use Zustand', id: '8', column: 'doing' },
  { title: 'Add logging to daily CRON', id: '9', column: 'doing' },
  { title: 'Set up DD dashboards for Lambda listener', id: '10', column: 'done' }
]


