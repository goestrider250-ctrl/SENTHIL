import { useState } from "react";

const App = () => {

  const [userData, setUserData] = useState({
    userName: "",
    userEmail: "",
    userAge: ""
  });

  const [arr, setArr] = useState([]);

  const handleChange = (e) => {
    setUserData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleClick = (e) => {
    e.preventDefault();

    const obj = {
      id: Date.now(),
      userName: userData.userName,
      userEmail: userData.userEmail,
      userAge: userData.userAge
    };

    setArr((prev) => [...prev, obj]);

    setUserData({
      userName: "",
      userEmail: "",
      userAge: ""
    });

    alert("Task Added Successfully!");
  };

  return (
    <>
      <h2>User Details</h2>

      <form onSubmit={handleClick}>

        <input
          type="text"
          name="userName"
          placeholder="Enter Name"
          value={userData.userName}
          onChange={handleChange}
        />
        <br /><br />

        <input
          type="email"
          name="userEmail"
          placeholder="Enter Email"
          value={userData.userEmail}
          onChange={handleChange}
        />
        <br /><br />

        <input
          type="text"
          name="userAge"
          placeholder="Enter Age"
          value={userData.userAge}
          onChange={handleChange}
        />
        <br /><br />

        <button type="submit">Add Task</button>

      </form>

      <h2>User List</h2>

      {arr.map((item) => (
        <div key={item.id}>
          <p>ID: {item.id}</p>
          <p>Name: {item.userName}</p>
          <p>Email: {item.userEmail}</p>
          <p>Age: {item.userAge}</p>
          <hr />
        </div>
      ))}

    </>
  );
};

export default App;