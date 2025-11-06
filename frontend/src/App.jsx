import Kanban from './components/Kanban'

const variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 }
}

export default function App() {
  return (
    <>
      <div className="app" style={{paddingBottom:0}}>
        <header className="header">
          <h1 className="title">Interactive ToDo</h1>
        </header>
      </div>
      <Kanban />
    </>
  )
}


