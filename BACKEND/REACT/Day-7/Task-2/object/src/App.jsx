import { useState } from 'react'

const App = () => {
  const [user, setUser] = useState({ name: "sk",age: 22,city: "Chennai"
  })
  const addEmail = () => {setUser((prev) => ({...prev,email: "sk@gmail.com"
    }))
  }

  const updateName = () => {
    setUser((prev) => ({...prev,name: "Senthil" }))
  }

  
  const updateAge = () => {setUser((prev) => ({...prev,age: 25
    }))
  }

  
  const deleteCity = () => {
    setUser((prev) => {const { city, ...rest } = prev
 return rest
    })
  }

  
  const updateMultiple = () => {
    setUser((prev) => ({...prev,name: "Senthil",age: 30,city: "Madurai"
    }))
  }

  return (
    <>
      <center>
        <h1>User Profile Management</h1>

        <hr />

        <button onClick={addEmail}>Add Email</button>

        <button onClick={updateName}>Update Name</button>

        <button onClick={updateAge}>Update Age</button>

        <button onClick={deleteCity}>Delete City</button>

        <button onClick={updateMultiple}>Update Multiple</button>

        <hr />

        <h2>User Details</h2>

        <h3>Name: {user.name}</h3>

        <h3>Age: {user.age}</h3>

        <h3>City: {user.city || "Not Available"}</h3>

        <h3>Email: {user.email || "Not Added"}</h3>

      </center>
    </>
  )
}

export default App