import React, { useEffect } from "react";

function Timeout() {
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      console.log("One-time message after 3 seconds");
    }, 3000);

    return () => {
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div>
      <h1>One-Time Timeout</h1>
    </div>
  );
}

export default Timeout;