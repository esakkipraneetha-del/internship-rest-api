const express = require("express");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

function sendError(res, status, code, message, details = null) {
  return res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {})
    }
  });
}

function validateInternshipPayload(body, { partial = false } = {}) {
  const errors = [];
  const fields = ["role", "company", "domain", "location", "duration", "stipend", "summary"];

  for (const field of fields) {
    const value = body[field];
    const isMissing = value === undefined || value === null || String(value).trim() === "";

    if (!partial && isMissing) {
      errors.push(`${field} is required`);
    } else if (value !== undefined && (typeof value !== "string" || value.trim() === "")) {
      errors.push(`${field} must be a non-empty string`);
    }
  }

  return errors;
}

app.get("/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

// GET /api/internships?page=1&limit=10&domain=Frontend
app.get("/api/internships", (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || "10", 10) || 10));
    const offset = (page - 1) * limit;
    const domain = req.query.domain ? String(req.query.domain).trim() : "";

    let totalQuery = "SELECT COUNT(*) AS total FROM internships";
    let listQuery = "SELECT * FROM internships";
    const params = [];

    if (domain && domain.toLowerCase() !== "all") {
      totalQuery += " WHERE LOWER(domain) = LOWER(?)";
      listQuery += " WHERE LOWER(domain) = LOWER(?)";
      params.push(domain);
    }

    const { total } = db.prepare(totalQuery).get(...params);
    const items = db
      .prepare(`${listQuery} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    sendError(res, 500, "INTERNAL_ERROR", "Failed to fetch internships");
  }
});

// GET /api/internships/:id
app.get("/api/internships/:id", (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, 400, "INVALID_ID", "Internship id must be a positive integer");
  }

  const item = db.prepare("SELECT * FROM internships WHERE id = ?").get(id);
  if (!item) {
    return sendError(res, 404, "NOT_FOUND", `Internship with id ${id} not found`);
  }

  return res.status(200).json({ success: true, data: item });
});

// POST /api/internships
app.post("/api/internships", (req, res) => {
  if (!req.body || typeof req.body !== "object") {
    return sendError(res, 400, "INVALID_JSON", "Request body must be valid JSON");
  }

  const errors = validateInternshipPayload(req.body, { partial: false });
  if (errors.length > 0) {
    return sendError(res, 400, "VALIDATION_ERROR", "Invalid internship input", errors);
  }

  const result = db
    .prepare(
      `INSERT INTO internships (role, company, domain, location, duration, stipend, summary)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.body.role.trim(),
      req.body.company.trim(),
      req.body.domain.trim(),
      req.body.location.trim(),
      req.body.duration.trim(),
      req.body.stipend.trim(),
      req.body.summary.trim()
    );

  const created = db
    .prepare("SELECT * FROM internships WHERE id = ?")
    .get(result.lastInsertRowid);

  return res.status(201).json({ success: true, data: created });
});

// PUT /api/internships/:id
app.put("/api/internships/:id", (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, 400, "INVALID_ID", "Internship id must be a positive integer");
  }

  const existing = db.prepare("SELECT * FROM internships WHERE id = ?").get(id);
  if (!existing) {
    return sendError(res, 404, "NOT_FOUND", `Internship with id ${id} not found`);
  }

  if (!req.body || typeof req.body !== "object") {
    return sendError(res, 400, "INVALID_JSON", "Request body must be valid JSON");
  }

  const errors = validateInternshipPayload(req.body, { partial: false });
  if (errors.length > 0) {
    return sendError(res, 400, "VALIDATION_ERROR", "Invalid internship input", errors);
  }

  db.prepare(
    `UPDATE internships
     SET role = ?, company = ?, domain = ?, location = ?, duration = ?, stipend = ?, summary = ?
     WHERE id = ?`
  ).run(
    req.body.role.trim(),
    req.body.company.trim(),
    req.body.domain.trim(),
    req.body.location.trim(),
    req.body.duration.trim(),
    req.body.stipend.trim(),
    req.body.summary.trim(),
    id
  );

  const updated = db.prepare("SELECT * FROM internships WHERE id = ?").get(id);
  return res.status(200).json({ success: true, data: updated });
});

// DELETE /api/internships/:id
app.delete("/api/internships/:id", (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, 400, "INVALID_ID", "Internship id must be a positive integer");
  }

  const existing = db.prepare("SELECT * FROM internships WHERE id = ?").get(id);
  if (!existing) {
    return sendError(res, 404, "NOT_FOUND", `Internship with id ${id} not found`);
  }

  db.prepare("DELETE FROM internships WHERE id = ?").run(id);
  return res.status(200).json({ success: true, deletedId: id });
});

// Unknown routes -> 404
app.use((req, res) => {
  sendError(res, 404, "ROUTE_NOT_FOUND", `Cannot ${req.method} ${req.originalUrl}`);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
