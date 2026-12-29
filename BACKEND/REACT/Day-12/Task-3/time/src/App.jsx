import React, { useState } from "react";
import Timer from "./Timer";

function App() {
  const [show, setShow] = useState(true);

  return (
    <div>
      <button onClick={() => setShow((prev) => !prev)}>
        Show / Hide Timer
      </button>

      {show && <Timer />}
    </div>
  );
}

export default App;