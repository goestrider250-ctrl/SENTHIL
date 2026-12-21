import { useNavigate } from "react-router-dom"


const About = () => {

  const navigate =useNavigate()

 

  return (
    <>
    
    <div>


      <button onClick={()=>{
        navigate("/Contact")
      }}>
        next page
      </button>
    </div>
      </>
  )
}

export default About

