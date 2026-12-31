
import { useState, useEffect } from 'react'

const App = () => {

  const [product, setProduct] = useState([])
  const [category, setCategory] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [loading, setLoading] = useState(true)

  // Fetch API
  useEffect(() => {

    const fetchProducts = async () => {

      try {

        const response = await fetch(
          'https://dummyjson.com/products?limit=0'
        )

        const data = await response.json()

      
        setProduct(data.products)

      
        const categories = data.products.map(
          (item) => item.category
        )

        // Remove duplicate categories
        const uniqueCategories = [...new Set(categories)]

        setCategory(uniqueCategories)

      } catch (error) {

        console.log('Error:', error)

      } finally {

        setLoading(false)

      }

    }

    fetchProducts()

  }, [])

 
  const filteredProducts = selectedCategory === 'All'
    ? product
    : product.filter(
        (item) => item.category === selectedCategory
      )

  return (

    <div style={{
      padding: '30px',
      fontFamily: 'Arial'
    }}>

      <h1>Product Categories</h1>

     

      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '30px'
      }}>

        <button
          onClick={() => setSelectedCategory('All')}
          style={{
            padding: '10px 20px',
            backgroundColor: selectedCategory === 'All' ? 'blue' : '#ddd',
            color: selectedCategory === 'All' ? 'white' : 'black',
            border: 'none',
            cursor: 'pointer',
            borderRadius: '5px'
          }}
        >
          All
        </button>

        {category.map((item, index) => (

          <button
            key={index}
            onClick={() => setSelectedCategory(item)}
            style={{
              padding: '10px 20px',
              backgroundColor: selectedCategory === item ? 'blue' : '#ddd',
              color: selectedCategory === item ? 'white' : 'black',
              border: 'none',
              cursor: 'pointer',
              borderRadius: '5px'
            }}
          >
            {item}
          </button>

        ))}

      </div>

     

      <h2>{selectedCategory} Products</h2>

    

      {loading ? (

        <h2>Loading...</h2>

      ) : (

        /* Product Display */

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px'
        }}>

          {filteredProducts.map((item) => (

            <div
              key={item.id}
              style={{
                border: '1px solid #ddd',
                padding: '15px',
                borderRadius: '10px',
                textAlign: 'center'
              }}
            >

              <img
                src={item.thumbnail}
                alt={item.title}
                style={{
                  width: '100%',
                  height: '180px',
                  objectFit: 'contain'
                }}
              />

              <h3>{item.title}</h3>

              <p>Category: {item.category}</p>

              <h3>${item.price}</h3>

            </div>

          ))}

        </div>

      )}

    </div>

  )

}

export default App
