
import { useState } from "react";

const App = () => {

  const [fruit, setFruit] = useState("");
  const [list, setList] = useState(["Apple", "Mango"]);
  const [edit, setEdit] = useState(null);

  const add = () => {
    if (fruit === "") return;

    if (edit !== null) {
      setList(list.map((item, i) => i === edit ? fruit : item));
      setEdit(null);
    } else {
      setList([...list, fruit]);
    }

    setFruit("");
  };

  return (
    <>
      <input value={fruit} onChange={(e) => setFruit(e.target.value)} />

      <button onClick={add}>
        {edit !== null ? "Update" : "Add"}
      </button>

      {list.map((item, i) => (
        <div key={i}>
          {item}

          <button onClick={() => {
            setFruit(item);
            setEdit(i);
          }}>Edit</button>

          <button onClick={() => {
            setList(list.filter((_, index) => index !== i));
          }}>Delete</button>
        </div>
      ))}
    </>
  );
};

export default App;
