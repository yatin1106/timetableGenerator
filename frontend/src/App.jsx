import { useState } from "react";
import "./App.css";

const DAY_COLORS = {
  Monday:"#4f46e5",Tuesday:"#0891b2",Wednesday:"#059669",Thursday:"#d97706",Friday:"#dc2626"
};

const blankTeacher   = () => ({ id: Date.now() + Math.random(), name: "" });
const blankClassroom = () => ({ id: Date.now() + Math.random(), roomNo: "" });
const blankSubject   = () => ({ id: Date.now() + Math.random(), name: "", code: "", teacherId: "" });

export default function App() {
  const [screen,    setScreen]    = useState("home");
  const [entries,   setEntries]   = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);
  const [activeDay, setActiveDay] = useState("All");
  const [teachers,   setTeachers]   = useState([blankTeacher()]);
  const [classrooms, setClassrooms] = useState([blankClassroom()]);
  const [subjects,   setSubjects]   = useState([blankSubject()]);

  async function loadDemo() {
    setLoading(true); setError(null);
    try {
      const res  = await fetch("http://localhost:3001/api/timetable");
      const data = await res.json();
      setEntries(data); setScreen("result");
    } catch { setError("Cannot connect to backend. Is the server running?"); setScreen("result"); }
    setLoading(false);
  }

  async function submitCustom() {
    if (teachers.some(t => !t.name.trim()))      return alert("Fill in all teacher names.");
    if (classrooms.some(c => !c.roomNo.trim()))  return alert("Fill in all room numbers.");
    if (subjects.some(s => !s.name.trim() || !s.code.trim() || !s.teacherId))
      return alert("Fill in all subject fields and assign a teacher.");

    setLoading(true); setError(null);
    const cleanTeachers   = teachers.map((t,i)   => ({ id:i+1, name:t.name.trim() }));
    const cleanClassrooms = classrooms.map((c,i)  => ({ id:i+1, roomNo:c.roomNo.trim() }));
    const cleanSubjects   = subjects.map((s,i)    => ({ id:i+1, name:s.name.trim(), code:s.code.trim(), teacherId:parseInt(s.teacherId) }));
    try {
      const res  = await fetch("http://localhost:3001/api/timetable", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ teachers:cleanTeachers, subjects:cleanSubjects, classrooms:cleanClassrooms })
      });
      const data = await res.json();
      if (data.error) setError(data.error);
      else { setEntries(data); setScreen("result"); }
    } catch { setError("Cannot connect to backend."); }
    setLoading(false);
  }

  function updateItem(list, setList, id, field, value) {
    setList(list.map(item => item.id === id ? { ...item, [field]: value } : item));
  }
  function removeItem(list, setList, id) {
    if (list.length === 1) return;
    setList(list.filter(item => item.id !== id));
  }

  const days     = ["All", ...new Set(entries.map(e => e.day))];
  const filtered = activeDay === "All" ? entries : entries.filter(e => e.day === activeDay);

  if (loading) return <div className="app center-screen"><div className="status">Generating timetable via C++...</div></div>;

  if (screen === "home") return (
    <div className="app center-screen">
      <div className="home-card">
        <span className="badge">DAA Project · JIIT · AY 2025–26</span>
        <h1>Smart Timetable<br/>Generator</h1>
        <p className="subtitle">Graph Coloring · Greedy · Backtracking</p>
        <p className="team">Paras Mehta · Yatin Khatri · Shubham</p>
        <div className="home-buttons">
          <button className="btn-primary"   onClick={() => { setScreen("demo"); loadDemo(); }}>⚡ Load Demo Timetable</button>
          <button className="btn-secondary" onClick={() => setScreen("custom")}>✏️ Build My Own Timetable</button>
        </div>
      </div>
    </div>
  );

  if (screen === "custom") return (
    <div className="app">
      <header className="header">
        <button className="back-btn" onClick={() => setScreen("home")}>← Back</button>
        <h1>Build Your Timetable</h1>
        <p className="subtitle">Add teachers, classrooms and subjects below</p>
      </header>
      <div className="form-grid">
        <section className="form-section">
          <div className="section-header">
            <h2>👨‍🏫 Teachers</h2>
            <button className="add-btn" onClick={() => setTeachers([...teachers, blankTeacher()])}>+ Add</button>
          </div>
          {teachers.map((t,i) => (
            <div className="form-row" key={t.id}>
              <span className="row-num">{i+1}</span>
              <input placeholder="Teacher name (e.g. Dr. A. Sharma)" value={t.name}
                onChange={e => updateItem(teachers,setTeachers,t.id,"name",e.target.value)} />
              <button className="del-btn" onClick={() => removeItem(teachers,setTeachers,t.id)}>✕</button>
            </div>
          ))}
        </section>
        <section className="form-section">
          <div className="section-header">
            <h2>🏫 Classrooms</h2>
            <button className="add-btn" onClick={() => setClassrooms([...classrooms, blankClassroom()])}>+ Add</button>
          </div>
          {classrooms.map((c,i) => (
            <div className="form-row" key={c.id}>
              <span className="row-num">{i+1}</span>
              <input placeholder="Room number (e.g. A-101)" value={c.roomNo}
                onChange={e => updateItem(classrooms,setClassrooms,c.id,"roomNo",e.target.value)} />
              <button className="del-btn" onClick={() => removeItem(classrooms,setClassrooms,c.id)}>✕</button>
            </div>
          ))}
        </section>
        <section className="form-section full-width">
          <div className="section-header">
            <h2>📚 Subjects</h2>
            <button className="add-btn" onClick={() => setSubjects([...subjects, blankSubject()])}>+ Add</button>
          </div>
          {subjects.map((s,i) => (
            <div className="form-row" key={s.id}>
              <span className="row-num">{i+1}</span>
              <input placeholder="Subject name" value={s.name}
                onChange={e => updateItem(subjects,setSubjects,s.id,"name",e.target.value)} />
              <input placeholder="Code (e.g. CS201)" value={s.code} className="short"
                onChange={e => updateItem(subjects,setSubjects,s.id,"code",e.target.value)} />
              <select value={s.teacherId}
                onChange={e => updateItem(subjects,setSubjects,s.id,"teacherId",e.target.value)}>
                <option value="">Assign teacher</option>
                {teachers.map((t,ti) => (
                  <option key={t.id} value={ti+1}>{t.name || `Teacher ${ti+1}`}</option>
                ))}
              </select>
              <button className="del-btn" onClick={() => removeItem(subjects,setSubjects,s.id)}>✕</button>
            </div>
          ))}
        </section>
      </div>
      {error && <p className="form-error">❌ {error}</p>}
      <div className="form-actions">
        <button className="btn-primary large" onClick={submitCustom}>🚀 Generate Timetable</button>
      </div>
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <button className="back-btn" onClick={() => setScreen("home")}>← Back</button>
        <h1>Generated Timetable</h1>
        <p className="subtitle">Jaypee Institute of Information Technology, Noida</p>
      </header>
      {error && <p className="form-error">❌ {error}</p>}
      <div className="stats">
        <Stat label="Subjects"   value={entries.length} />
        <Stat label="Time Slots" value={new Set(entries.map(e=>e.slot)).size} />
        <Stat label="Rooms Used" value={new Set(entries.map(e=>e.room)).size} />
        <Stat label="Algorithm"  value="Graph Coloring" />
      </div>
      <div className="tabs">
        {days.map(day => (
          <button key={day} className={`tab ${activeDay===day?"active":""}`}
            style={activeDay===day&&day!=="All"?{backgroundColor:DAY_COLORS[day],borderColor:DAY_COLORS[day]}:{}}
            onClick={() => setActiveDay(day)}>{day}</button>
        ))}
      </div>
      <div className="table-wrapper">
        <table className="timetable">
          <thead><tr><th>#</th><th>Day</th><th>Time</th><th>Subject</th><th>Code</th><th>Teacher</th><th>Room</th></tr></thead>
          <tbody>
            {filtered.map((e,i) => (
              <tr key={i}>
                <td className="slot-num">{e.slot}</td>
                <td><span className="day-badge" style={{backgroundColor:(DAY_COLORS[e.day]||"#4f46e5")+"22",color:DAY_COLORS[e.day]||"#4f46e5",borderColor:(DAY_COLORS[e.day]||"#4f46e5")+"55"}}>{e.day}</span></td>
                <td className="time">{e.time}</td>
                <td className="subject">{e.subject}</td>
                <td><span className="code-badge">{e.code}</span></td>
                <td className="teacher">{e.teacher}</td>
                <td><span className="room-badge">{e.room}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="complexity">
        <h3>Algorithm Complexity</h3>
        <div className="complexity-grid">
          <ComplexityCard algo="Graph Construction"  big="O(V²)"      note="Build conflict graph" />
          <ComplexityCard algo="Greedy Coloring"     big="O(V²)"      note="Assign time slots" />
          <ComplexityCard algo="Backtracking"        big="O(kᵛ)"      note="Optimal resolution" />
          <ComplexityCard algo="Greedy Optimization" big="O(V log V)" note="Sort & compact" />
        </div>
        <p className="complexity-note">V = number of subjects · k = number of time slots</p>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return <div className="stat"><span className="stat-value">{value}</span><span className="stat-label">{label}</span></div>;
}
function ComplexityCard({ algo, big, note }) {
  return <div className="c-card"><span className="c-algo">{algo}</span><span className="c-big">{big}</span><span className="c-note">{note}</span></div>;
}