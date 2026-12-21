import { Link } from 'react-router-dom'
import React from 'react'

const Navbar = () => {
  return (
    <>
      <div className="flex items-center justify-between px-8 py-3 bg-slate-900 shadow-lg sticky top-0 z-50">

     
        <div className="flex items-center gap-3">
          <img src="/logo.jpg"alt="Logo" className="w-14 h-14 object-contain"/>

          <h2 className="font-extrabold text-2xl tracking-widest text-blue-400">
            DRAGO
          </h2>
        </div>

                 <div className="flex items-center gap-8">
                 <Link to="/" className="text-white font-medium hover:text-blue-400 transition duration-300">
                   HOME
                  </Link>

                      <Link to="/About" className="text-white font-medium hover:text-blue-400 transition duration-300">
                       ABOUT
                          </Link>
                            <Link to="/CONTACT" className="text-white font-medium hover:text-blue-400 transition duration-300">
                       CONTACT
                          </Link>
                </div>
                <div>
          <button className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition duration-300">
            LOGIN
          </button>
        </div>

      </div>
    </>
  )
}

export default Navbar
