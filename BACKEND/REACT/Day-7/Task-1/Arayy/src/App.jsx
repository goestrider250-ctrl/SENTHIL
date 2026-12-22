import React, { useState } from 'react'

const App = () => {
        const[fruit,setFruit]=useState(["Apple","Mango","Orange"]);
        const [newFruit, setNewFruit] = useState("");
        const adding = () => {setFruit((prev) => [...prev, newFruit]);
          setNewFruit("");
         };
  return (
        <>
        <h1>FruiteManagement</h1>


        <input type="text"value={newFruit}onChange={(e) => setNewFruit(e.target.value)}placeholder="Enter fruit"
            
        />
        <button onClick={adding}>Add</button>
        {fruit.map((value)=>{
            return <h2>{value}</h2>;
        })}
        </>
  )
}

export default App
