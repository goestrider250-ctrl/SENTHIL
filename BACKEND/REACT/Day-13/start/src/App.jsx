import React from 'react'

import React, { useState, useEffect } from 'react'

const App = () => {

  const [count, setCount] = useState(0)
  const [stop, setStop] = useState(false)

  useEffect(() => {

    if (stop) return

    const timerId = setInterval(() => {
      setCount((prev) => prev + 1)
    }, 1000)

    return () => {
      clearInterval(timerId)
    }

  }, [stop])

  const handleClick = () => {
    setStop(true)
  }

  return (
    <div>
      <h1>Timer: {count}</h1>

      <button onClick={handleClick}>
        Stop
      </button>
      
      
    </div>
  )
}

export default App

