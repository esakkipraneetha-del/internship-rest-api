const { DatabaseSync } = require("node:sqlite");
const path = require("path");

const dbPath = path.join(__dirname, "internships.db");
const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS internships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    company TEXT NOT NULL,
    domain TEXT NOT NULL,
    location TEXT NOT NULL,
    duration TEXT NOT NULL,
    stipend TEXT NOT NULL,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

const countRow = db.prepare("SELECT COUNT(*) AS count FROM internships").get();

if (countRow.count === 0) {
  const insert = db.prepare(`
    INSERT INTO internships (role, company, domain, location, duration, stipend, summary)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const seedData = [
    [
      "Frontend Developer Intern",
      "BrightWave Labs",
      "Frontend",
      "Remote",
      "3 Months",
      "$600 / mo",
      "Build responsive UI components with semantic HTML, CSS, and JavaScript."
    ],
    [
      "Backend API Intern",
      "CloudLedger Systems",
      "Backend",
      "Bengaluru / Hybrid",
      "6 Months",
      "$750 / mo",
      "Build REST APIs, validate payloads, and work with relational databases."
    ],
    [
      "Data Analytics Intern",
      "MetricPulse",
      "Data",
      "Remote",
      "3 Months",
      "$550 / mo",
      "Analyze datasets, query tables, and prepare weekly reports."
    ],
    [
      "UI/UX Design Intern",
      "CraftGrid Studio",
      "Design",
      "Chennai / Remote",
      "4 Months",
      "$500 / mo",
      "Design accessible layouts, wireframes, and reusable components."
    ]
  ];

  for (const row of seedData) {
    insert.run(...row);
  }
}

module.exports = db;
