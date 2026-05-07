const express = require("express");
const cors    = require("cors");
const { execSync, exec } = require("child_process");
const path    = require("path");

const app  = express();
const PORT = 3001;
app.use(cors());
app.use(express.json());

const CPP_SRC = path.join(__dirname, "timetable.cpp");
const CPP_BIN = path.join(__dirname, "timetable");

console.log("Compiling C++ file...");
try {
  execSync(`g++ -std=c++17 -O2 -o ${CPP_BIN} ${CPP_SRC}`);
  console.log("Compiled successfully!");
} catch (err) {
  console.error("Compilation failed:", err.stderr?.toString());
  process.exit(1);
}

const DEMO_DATA = {
  teachers: [
    {id:1,name:"Dr. A. Sharma"},{id:2,name:"Dr. B. Gupta"},
    {id:3,name:"Dr. C. Verma"},{id:4,name:"Dr. D. Singh"},{id:5,name:"Dr. E. Kumar"}
  ],
  subjects: [
    {id:1,name:"Data Structures",code:"CS201",teacherId:1},
    {id:2,name:"Design & Analysis of Algo",code:"CS301",teacherId:1},
    {id:3,name:"Database Management",code:"CS302",teacherId:2},
    {id:4,name:"Operating Systems",code:"CS303",teacherId:2},
    {id:5,name:"Computer Networks",code:"CS401",teacherId:3},
    {id:6,name:"Software Engineering",code:"CS402",teacherId:3},
    {id:7,name:"Machine Learning",code:"CS501",teacherId:4},
    {id:8,name:"Web Technologies",code:"CS403",teacherId:4},
    {id:9,name:"Compiler Design",code:"CS404",teacherId:5},
    {id:10,name:"Artificial Intelligence",code:"CS502",teacherId:5}
  ],
  classrooms: [
    {id:1,roomNo:"A-101"},{id:2,roomNo:"A-102"},
    {id:3,roomNo:"B-201"},{id:4,roomNo:"B-202"},{id:5,roomNo:"Lab-1"}
  ]
};

function runCpp(inputData, res) {
  const child = exec(CPP_BIN, (error, stdout, stderr) => {
    if (error) return res.status(500).json({ error: "C++ execution failed" });
    try { res.json(JSON.parse(stdout)); }
    catch { res.status(500).json({ error: "Invalid JSON from C++" }); }
  });
  child.stdin.write(JSON.stringify(inputData));
  child.stdin.end();
}

app.get("/api/timetable",  (req, res) => runCpp(DEMO_DATA, res));
app.post("/api/timetable", (req, res) => {
  const { teachers, subjects, classrooms } = req.body;
  if (!subjects?.length) return res.status(400).json({ error: "Add at least one subject." });
  runCpp({ teachers, subjects, classrooms }, res);
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));