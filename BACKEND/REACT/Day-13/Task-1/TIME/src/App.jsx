
 import { useState,useEffect } from 'react'

const App = () => {
  const [product, setProduct] = useState([])
  const [search, setSearch] = useState("")
 

  return (
    <div>
      <h1>PRODUCT SEARCH</h1>
      <input
        type="text"
        placeholder="Search for a product..."
        value={search}
        onChange={(e) => setSearch (e.target.value)}
      />
    </div>
  )
}

export default App
