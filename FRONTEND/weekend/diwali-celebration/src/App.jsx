import Navbar from './components/Navbar'
import Home from './components/Home'
import About from './components/About'
import Countdown from './components/Countdown'
import Celebration from './components/Celebration'
import Wishes from './components/Wishes'
import './App.css'

function App() {
  return (
    <>
      <Navbar />
      <Home />
      <Countdown />
      <About />
      <Celebration />
      <Wishes />

      <footer
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          width: '100%',
          margin: 0,
          padding: '36px 20px',
          boxSizing: 'border-box',
          background: '#0c0617',
          borderTop: '1px solid rgba(255, 209, 102, 0.15)',
          textAlign: 'center',
        }}
      >
        <h2
          style={{
            width: '100%',
            margin: 0,
            padding: 0,
            color: '#ffd166',
            fontSize: '1.4rem',
            lineHeight: 1.5,
            textAlign: 'center',
          }}
        >
          🪔 Happy Diwali 2026 🪔
        </h2>

        <p
          style={{
            width: '100%',
            margin: 0,
            padding: 0,
            color: '#b6a6c8',
            fontSize: '0.95rem',
            lineHeight: 1.6,
            textAlign: 'center',
          }}
        >
          Made with ❤️ using React
        </p>
      </footer>
    </>
  )
}

export default App