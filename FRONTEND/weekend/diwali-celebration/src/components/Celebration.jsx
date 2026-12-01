import { useState } from 'react'

function Celebration() {
  const [lit, setLit] = useState(false)

  const items = [
    {
      emoji: '🪔',
      title: 'Lighting Diyas',
      desc: 'Light diyas and spread positivity.'
    },
    {
      emoji: '🎆',
      title: 'Fireworks',
      desc: 'Enjoy a bright and colourful celebration.'
    },
    {
      emoji: '🍬',
      title: 'Sweets',
      desc: 'Share delicious sweets with family.'
    },
    {
      emoji: '🌸',
      title: 'Rangoli',
      desc: 'Decorate your home with beautiful designs.'
    }
  ]

  return (
    <section className="celebration section" id="celebration">
      <h1>Diwali Celebrations</h1>

      <div className="cards">
        {items.map((item, index) => (
          <div className="card" key={index}>
            <h1>{item.emoji}</h1>
            <h2>{item.title}</h2>
            <p>{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="light-diya">
        <h2>Light Your Diya 🪔</h2>

        <button onClick={() => setLit(!lit)}>
          {lit ? 'DRAGO' : 'SENTHIL'}
        </button>

        <h1 className={lit ? 'lit' : ''}>
          {lit ? '✨ 🪔 ✨' : '🪔'}
        </h1>

        <p>
          {lit
            ? 'Your light spreads happiness!'
            : 'Click the button to light your diya.'}
        </p>
      </div>
    </section>
  )
}

export default Celebration