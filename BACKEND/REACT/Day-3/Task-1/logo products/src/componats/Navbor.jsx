import React from 'react'
import logo from '../assets/logo.jpeg'

const Navbor = () => {
  return (
    <>
      <div className="flex justify-between items-center bg-gray-900 text-white p-4">

        <div>
          <img src={logo}alt="Drago Pit Shop Logo" className="w-18   h-20 object-contain rounded-4xl"
          />
        </div>

        <div className="flex gap-6 items-center">
          <a href="/">Home</a>
          <a href="/">About</a>
          <a href="/">Product</a>
          <a href="/">Cart</a>
          <button className='w-30 bg-amber-600 p-2 rounded-3xl'>Login</button>
        </div>

      </div>
    </>
  )
}

export default Navbor