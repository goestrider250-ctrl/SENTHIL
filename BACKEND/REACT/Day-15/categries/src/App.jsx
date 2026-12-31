
import React, { useState, useEffect } from 'react'

const App = () => {

  const [users, setUsers] = useState(
    JSON.parse(localStorage.getItem('users')) || []
  )

  const [loginUser, setLoginUser] = useState(
    JSON.parse(localStorage.getItem('loginUser')) || null
  )

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  const [showLogin, setShowLogin] = useState(false)
  const [message, setMessage] = useState('')

  // Local Storage
  useEffect(() => {
    localStorage.setItem('users', JSON.stringify(users))
  }, [users])

  // Register
  const handleRegister = (e) => {
    e.preventDefault()

    if (!username || !email || !password || !confirmPassword) {
      setMessage('Please fill all fields')
      return
    }

    if (!email.includes('@') || !email.includes('.')) {
      setMessage('Enter valid email')
      return
    }

    if (password.length < 6) {
      setMessage('Password must contain 6 characters')
      return
    }

    if (password !== confirmPassword) {
      setMessage('Password does not match')
      return
    }

    const checkEmail = users.find(
      (user) => user.email === email
    )

    if (checkEmail) {
      setMessage('Email already exists')
      return
    }

    const newUser = {
      username,
      email,
      password
    }

    setUsers([...users, newUser])

    setMessage('Registration successful')

    setUsername('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
  }

  // Login
  const handleLogin = (e) => {
    e.preventDefault()

    const user = users.find(
      (user) =>
        user.email === loginEmail &&
        user.password === loginPassword
    )

    if (user) {
      setLoginUser(user)

      localStorage.setItem(
        'loginUser',
        JSON.stringify(user)
      )

      setMessage('')
    } else {
      setMessage('Invalid email or password')
    }
  }

  // Logout
  const handleLogout = () => {
    setLoginUser(null)
    localStorage.removeItem('loginUser')
    setLoginEmail('')
    setLoginPassword('')
    setShowLogin(false)
    setMessage('')
  }

  return (
    <div>

      {loginUser ? (

        // Dashboard
        <div>
          <h1>Welcome {loginUser.username}</h1>

          <h3>{loginUser.email}</h3>

          <button onClick={handleLogout}>
            Logout
          </button>
        </div>

      ) : (

        <div>

          {!showLogin ? (

            // Registration Form
            <div>

              <h2>Registration Form</h2>

              <form onSubmit={handleRegister}>

                <input
                  type="text"
                  placeholder="Enter Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />

                <br /><br />

                <input
                  type="email"
                  placeholder="Enter Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <br /><br />

                <input
                  type="password"
                  placeholder="Enter Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <br /><br />

                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />

                <br /><br />

                <button type="submit">
                  Register
                </button>

              </form>

              <p>{message}</p>

              <button onClick={() => {
                setShowLogin(true)
                setMessage('')
              }}>
                Already Registered? Login
              </button>

            </div>

          ) : (

            // Login Form
            <div>

              <h2>Login Form</h2>

              <form onSubmit={handleLogin}>

                <input
                  type="email"
                  placeholder="Enter Email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />

                <br /><br />

                <input
                  type="password"
                  placeholder="Enter Password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />

                <br /><br />

                <button type="submit">
                  Login
                </button>

              </form>

              <p>{message}</p>

              <button onClick={() => {
                setShowLogin(false)
                setMessage('')
              }}>
                Back to Register
              </button>

            </div>

          )}

        </div>

      )}

    </div>
  )
}

export default App
