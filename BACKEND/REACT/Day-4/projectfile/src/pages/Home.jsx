import React from 'react'
import { useNavigate } from 'react-router-dom'

const Home = () => {
 
   const navigate=useNavigate()
    const click = ()=>{
      navigate("/About")
    }

  return (
   <>
    
     <div>
        
        <button onClick={click}>
        move to about page
        </button>

     </div>



   </> 
  )
}

export default Home
