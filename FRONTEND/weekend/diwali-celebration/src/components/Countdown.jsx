
import { useEffect, useState } from 'react'

function Countdown() {

  const targetDate = new Date('October 29, 2027 00:00:00').getTime()

  const [time, setTime] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  })

  useEffect(() => {

    const timer = setInterval(() => {

      const now = new Date().getTime()
      const difference = targetDate - now

      if (difference <= 0) {
        clearInterval(timer)
        return
      }

      setTime({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / (1000 * 60)) % 60),
        seconds: Math.floor((difference / 1000) % 60)
      })

    }, 1000)

    return () => clearInterval(timer)

  }, [targetDate])

  return (
    <section className="countdown">

      <h2>Countdown to Diwali 2027</h2>

      <div className="timer">

        <div>
          <h1>{time.days}</h1>
          <p>Days</p>
        </div>

        <div>
          <h1>{time.hours}</h1>
          <p>Hours</p>
        </div>

        <div>
          <h1>{time.minutes}</h1>
          <p>Minutes</p>
        </div>

        <div>
          <h1>{time.seconds}</h1>
          <p>Seconds</p>
        </div>

      </div>

    </section>
  )
}

export default Countdown
