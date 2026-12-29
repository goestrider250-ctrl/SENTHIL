
import { useState, useEffect } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  // First useEffect - Log count when it changes
  useEffect(() => {
    console.log("Count value:", count);
  }, [count]);

  // Second useEffect - Timer
  useEffect(() => {
    const timerId = setInterval(() => {
      setCount((prev) => prev + 1);
    }, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, []);

  const handleClick = () => {
    setCount(count + 1);
  };

  return (
    <div>
      <h2>Combined Counter</h2>
      <h1>{count}</h1>
      <button onClick={handleClick}>Increment</button>
    </div>
  );
}

export default Counter;
