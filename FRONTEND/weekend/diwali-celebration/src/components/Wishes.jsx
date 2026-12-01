
import { useState } from 'react'

function Wishes() {

  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const generateWish = () => {

    if (name.trim() === '') {
      setMessage('Please enter your name!')
      return
    }

    setMessage(
      `Happy Diwali, ${name}! 🪔 May your life be filled with happiness, success and prosperity!`
    )
  }

  return (
    <section className="wishes section" id="wishes">

      <h1>Generate Your Diwali Wishes</h1>

      <p>Enter your name and create a beautiful Diwali wish.</p>

      <input
        type="text"
        placeholder="Enter your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <button onClick={generateWish}>
        Generate Wishes ✨
      </button>

      {message && (
        <h2 className="wish-message">
          {message}
        </h2>
      )}

    </section>
  )
}

export default Wishes
