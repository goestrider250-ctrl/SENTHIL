import { useState } from "react";

const App = () => {

  const [userData, setUserData] = useState({
    userName: "",
    userEmail: "",
    userAge: ""
  });

  const handleChange = (e) => {
    setUserData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <>
      <h2>User Details</h2>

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

      <h3>User Data</h3>
      <p>Name: {userData.userName}</p>
      <p>Email: {userData.userEmail}</p>
      <p>Age: {userData.userAge}</p>
    </>
  );
};

export default App;