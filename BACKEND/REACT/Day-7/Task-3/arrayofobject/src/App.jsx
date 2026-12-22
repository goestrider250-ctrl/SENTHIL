
import { useState } from "react";

const App = () => {

  const [students, setStudents] = useState([
    { id: 1, name: "senthil", marks: 80 },
    { id: 2, name: "meju", marks: 65 },
    { id: 3, name: "sk", marks: 90 }
  ]);

  const [name, setName] = useState("");
  const [marks, setMarks] = useState("");

  return (
    <>
      <h1>Student Management</h1>

      <input placeholder="Name" onChange={(e) => setName(e.target.value)} />
      <input placeholder="Marks" onChange={(e) => setMarks(e.target.value)} />

      <button onClick={() => {
        setStudents([...students, { id: students.length + 1, name, marks: Number(marks) }]);
      }}>Add</button>

      <h3>Total Students: {students.length}</h3>

      <button onClick={() => setStudents(students.map(e => ({ ...e, marks: Math.min(e.marks + 5, 100) })))}>Increase +5</button>

      {students.map(e => (
        <div key={e.id}>
          <p>{e.name} - {e.marks}</p>

          <button onClick={() => setStudents(students.map(a => a.id === e.id ? { ...a, name, marks: Number(marks) } : a))}>Update</button>

          <button onClick={() => setStudents(students.filter(a => a.id !== e.id))}>Delete</button>
        </div>
      ))}

      <h3>Above 75</h3>

      {students.filter(e => e.marks > 75).map(e => (
        <p key={e.id}>{e.name} - {e.marks}</p>
      ))}
    </>
  );
};

export default App;
