import React from 'react'
import productImage1 from '../assets/1.jpg'
import productImage2 from '../assets/2.jpg'
import productImage3 from '../assets/3.jpg'
import productImage4 from '../assets/4.jpg'
import productImage5 from '../assets/5.jpg'
import productImage6 from '../assets/6.jpg'

const Product = () => {
  return (
    <div className="mx-auto text-center w-full bg-white border rounded-lg shadow-md p-4  hover:shadow-xl transition grid grid-cols-3 gap-6">
        


          <div className="border rounded-lg shadow-md p-4 bg-white">
        <img className="w-full h-40 object-cover" src={productImage1} alt="Product1" />
        <h2 className="font-bold text-lg">Product 1</h2>
        <p className="text-green-600">Prize-$4999</p>
        <button className="bg-blue-600 text-white w-full hover:bg-blue-700 p-2 rounded-lg">Add to cart</button>
         </div>


          <div className="border rounded-lg shadow-md p-4 bg-white">
         <img className="w-full h-40 object-cover" src={productImage2} alt="Product2" />
         <h2  className="font-bold text-lg">Product 2</h2>
        <p className="text-green-600">Prize-$4999</p>
        <button className="bg-blue-600 text-white w-full hover:bg-blue-700 p-2 rounded-lg">Add to cart</button>
          </div>



            <div className="border rounded-lg shadow-md p-4 bg-white">
          <img className="w-full h-40 object-cover" src={productImage3} alt="Product3" />
          <h2  className="font-bold text-lg">Product 3</h2>
        <p className="text-green-600">Prize-$4999</p>
        <button className="bg-blue-600 text-white w-full hover:bg-blue-700 p-2 rounded-lg">Add to cart</button>
             </div>
                  


              <div className="border rounded-lg shadow-md p-4 bg-white">
           <img className="w-full h-40 object-cover" src={productImage4} alt="Product4" />
           <h2  className="font-bold text-lg">Product 4</h2>
        <p className="text-green-600">Prize-$4999</p>
        <button className="bg-blue-600 text-white w-full hover:bg-blue-700 p-2 rounded-lg">Add to cart</button>
              </div>



               <div className="border rounded-lg shadow-md p-4 bg-white">
            <img className="w-full h-40 object-cover" src={productImage5} alt="Product5" />
            <h2  className="font-bold text-lg">Product 5</h2>
        <p className="text-green-600">Prize-$4999</p>
        <button className="bg-blue-600 text-white w-full hover:bg-blue-700 p-2 rounded-lg">Add to cart</button>
                </div>
                      



               <div className="border rounded-lg shadow-md p-4 bg-white">
             <img className="w-full h-40 object-cover" src={productImage6} alt="Product6" />
             <h2  className="font-bold text-lg">Product 6</h2>
        <p className="text-green-600">Prize-$4999</p>
        <button className="bg-blue-600 text-white w-full hover:bg-blue-700 p-2 rounded-lg">Add to cart</button>
               </div>

       </div>
   
    
  )
}

export default Product