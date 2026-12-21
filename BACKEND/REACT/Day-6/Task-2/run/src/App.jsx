
import React, { useState } from 'react'

const App = () => {

  const [show, setShow] = useState(false)

  const handleClick = () => {
    setShow(!show)
  }

  return (
    <>
      <div>
        <h1>Password</h1>

        <input
          type={show ? "text" : "password"}
          placeholder="Enter Password"
        />

        <button onClick={handleClick}>
          {show ? "Hide" : "Show"}
        </button>

      </div>
    </>
  )
}

export default App
