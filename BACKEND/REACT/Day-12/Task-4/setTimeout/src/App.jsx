import React, { useState } from "react";
import Timeout from "./Timeout.jsx";

function App() {
  const [show, setShow] = useState(true);

  return (
    <div>
      <button onClick={() => setShow((prev) => !prev)}>
        Show / Hide
      </button>

      {show && <Timeout />}
    </div>
  );
}

export default App;