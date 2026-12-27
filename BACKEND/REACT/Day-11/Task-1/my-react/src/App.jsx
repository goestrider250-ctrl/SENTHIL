
import { useState } from "react";

const App = () => {

  const [userData, setUserData] = useState({
    userName: "",
    userEmail: "",
    userPassword: ""
  });

  const handleChange = (e) => {
    setUserData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  console.log(userData);

  return (
    <>
      <h1>User Form</h1>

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
        type="password"
        name="userPassword"
        placeholder="Enter Password"
        value={userData.userPassword}
        onChange={handleChange}
      />

    </>
  );
};

export default App;
