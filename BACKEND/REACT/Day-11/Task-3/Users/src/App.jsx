
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const App = () => {

  const navigate = useNavigate();

  const data = [
    {
      userEmail: "senthil@gmail.com",
      userPassword: "12345"
    },
    {
      userEmail: "arun@gmail.com",
      userPassword: "67890"
    }
  ];

  const [userData, setUserData] = useState({
    userEmail: "",
    userPassword: ""
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    setUserData({
      ...userData,
      [e.target.name]: e.target.value
    });
  };

  const handleLogin = (e) => {
    e.preventDefault();

    const found = data.find(
      (item) =>
        item.userEmail === userData.userEmail &&
        item.userPassword === userData.userPassword
    );

    if (found) {
      navigate("/dashboard");
    } else {
      setError("Invalid Email or Password");
    }
  };

  return (
    <>
      <h1>Login Form</h1>

      <form onSubmit={handleLogin}>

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

        <br /><br />

        <button type="submit">Login</button>

      </form>

      <p>{error}</p>
    </>
  );
};

export default App;
