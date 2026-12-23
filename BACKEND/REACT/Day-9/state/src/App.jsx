
import { useState } from "react";

const App = () => {

  const [user, setUser] = useState([]);

  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");

  const [editId, setEditId] = useState(null);
  const [editedUser, setEditedUser] = useState({});

  const handleAdd = () => {
    if (name === "" || age === "" || email === "") return;

    setUser([...user, {
      id: Date.now(),
      name,
      age,
      email
    }]);

    setName("");
    setAge("");
    setEmail("");
  };

  const handleEdit = (index) => {
    setEditId(index);
    setEditedUser({ ...user[index] });
  };

  const handleSave = () => {
    const updated = [...user];
    updated[editId] = { ...editedUser };

    setUser(updated);
    setEditId(null);
    setEditedUser({});
  };

  const handleCancel = () => {
    setEditId(null);
    setEditedUser({});
  };

  const handleDelete = (index) => {
    setUser(user.filter((_, i) => i !== index));
  };

  return (
    <>
      <h1>User List</h1>

      <input
        placeholder="Enter Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        placeholder="Enter Age"
        value={age}
        onChange={(e) => setAge(e.target.value)}
      />

      <input
        placeholder="Enter Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <button onClick={handleAdd}>Add User</button>

      <hr />

      {user.map((User, index) => (

        <div key={User.id}>

          {editId === index ? (
            <>
              <input
                value={editedUser.name}
                onChange={(e) =>
                  setEditedUser({ ...editedUser, name: e.target.value })
                }
              />

              <input
                value={editedUser.age}
                onChange={(e) =>
                  setEditedUser({ ...editedUser, age: e.target.value })
                }
              />

              <input
                value={editedUser.email}
                onChange={(e) =>
                  setEditedUser({ ...editedUser, email: e.target.value })
                }
              />

              <button onClick={handleSave}>Save</button>
              <button onClick={handleCancel}>Cancel</button>
            </>
          ) : (
            <>
              <h3>{User.name}</h3>
              <p>{User.age}</p>
              <p>{User.email}</p>

              <button onClick={() => handleEdit(index)}>Edit</button>
              <button onClick={() => handleDelete(index)}>Delete</button>
            </>
          )}

          <hr />

        </div>
      ))}

    </>
  );
};

export default App;
