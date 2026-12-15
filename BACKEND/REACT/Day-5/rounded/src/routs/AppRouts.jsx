import React from 'react'
import { Route,Routes } from 'react-router-dom'
import Home from '../pages/Home'
import About from '../pages/About'
import Login from '../pages/Login'
import Navbar from "../componats/Navbar";
import Contact from '../pages/Contact'

const AppRouts = () => {
  return (
   <>
      <Navbar/>

       <Routes>
        <Route path="" element={<Home/>} />
            <Route path="/About" element={<About/>} />
                <Route path="/Login" element={<Login/>} />
                 <Route path="/Contact" element={<Contact/>} />



       </Routes>

   </>
  )
}

export default AppRouts
