const http = require("http");
const crypto = require("crypto");
const { readMedicines, writeMedicines } = require("./utils/helpers");

const PORT = Number(process.env.PORT) || 5000;
const MAX_BODY_SIZE = 1024 * 1024;
const MEDICINE_FIELDS = ["name", "strength", "category", "price"];

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

function validateMedicine(data, { partial = false } = {}) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Medicine details must be a JSON object";
  }

  const fields = partial ? Object.keys(data).filter((key) => MEDICINE_FIELDS.includes(key)) : MEDICINE_FIELDS;
  if (partial && fields.length === 0) return "Provide at least one editable medicine field";

  for (const field of fields) {
    if (field === "price") {
      if (typeof data.price !== "number" || !Number.isFinite(data.price) || data.price < 0) {
        return "Price must be a non-negative number";
      }
    } else if (typeof data[field] !== "string" || data[field].trim() === "") {
      return `${field[0].toUpperCase()}${field.slice(1)} must be a non-empty string`;
    }
  }
  return null;
}

async function readJsonBody(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > MAX_BODY_SIZE) {
      const error = new Error("Request body is too large");
      error.statusCode = 413;
      throw error;
    }
  }
  try {
    return JSON.parse(body);
  } catch {
    const error = new Error("Request body must contain valid JSON");
    error.statusCode = 400;
    throw error;
  }
}

async function handleRequest(req, res) {
  const url = new URL(req.url, "http://localhost");
  const pathname = url.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204, { Allow: "GET, POST, PUT, PATCH, DELETE, OPTIONS" });
    return res.end();
  }

  if (req.method === "GET" && pathname === "/") {
    return sendJson(res, 200, { success: true, message: "Welcome to Pharmacy File Manager API!" });
  }

  if (pathname === "/api/medicines" && req.method === "GET") {
    try {
      let medicines = await readMedicines();
      const query = (url.searchParams.get("q") || url.searchParams.get("search") || "").trim().toLowerCase();
      const category = (url.searchParams.get("category") || "").trim().toLowerCase();
      if (query) {
        medicines = medicines.filter((medicine) =>
          [medicine.name, medicine.strength, medicine.category].some((value) => String(value || "").toLowerCase().includes(query))
        );
      }
      if (category) medicines = medicines.filter((medicine) => String(medicine.category || "").toLowerCase() === category);
      return sendJson(res, 200, { success: true, count: medicines.length, data: medicines });
    } catch (error) {
      console.error("Unable to read medicines:", error);
      return sendJson(res, 500, { success: false, message: "Unable to read medicines" });
    }
  }

  if (pathname === "/api/medicines" && req.method === "POST") {
    try {
      const medicineData = await readJsonBody(req);
      const validationError = validateMedicine(medicineData);
      if (validationError) return sendJson(res, 400, { success: false, message: validationError });

      const medicines = await readMedicines();
      const newMedicine = {
        id: crypto.randomUUID(),
        name: medicineData.name.trim(),
        strength: medicineData.strength.trim(),
        category: medicineData.category.trim(),
        price: medicineData.price,
        createdAt: new Date().toISOString(),
      };
      medicines.push(newMedicine);
      await writeMedicines(medicines);
      return sendJson(res, 201, { success: true, message: "Medicine added successfully", data: newMedicine });
    } catch (error) {
      if (error.statusCode) return sendJson(res, error.statusCode, { success: false, message: error.message });
      console.error("Unable to save medicine:", error);
      return sendJson(res, 500, { success: false, message: "Unable to save medicine" });
    }
  }

  const medicineMatch = pathname.match(/^\/api\/medicines\/([^/]+)$/);
  if (medicineMatch) {
    const medicineId = decodeURIComponent(medicineMatch[1]);
    if (req.method === "GET" || req.method === "PUT" || req.method === "PATCH" || req.method === "DELETE") {
      try {
        const medicines = await readMedicines();
        const medicineIndex = medicines.findIndex((medicine) => medicine.id === medicineId);
        if (medicineIndex === -1) return sendJson(res, 404, { success: false, message: "Medicine not found" });

        if (req.method === "GET") {
          return sendJson(res, 200, { success: true, data: medicines[medicineIndex] });
        }
        if (req.method === "DELETE") {
          medicines.splice(medicineIndex, 1);
          await writeMedicines(medicines);
          return sendJson(res, 200, { success: true, message: "Medicine deleted successfully" });
        }

        const updateData = await readJsonBody(req);
        const validationError = validateMedicine(updateData, { partial: req.method === "PATCH" });
        if (validationError) return sendJson(res, 400, { success: false, message: validationError });
        const safeUpdates = {};
        for (const field of MEDICINE_FIELDS) {
          if (Object.hasOwn(updateData, field)) safeUpdates[field] = field === "price" ? updateData[field] : updateData[field].trim();
        }
        medicines[medicineIndex] = { ...medicines[medicineIndex], ...safeUpdates, updatedAt: new Date().toISOString() };
        await writeMedicines(medicines);
        return sendJson(res, 200, { success: true, message: "Medicine updated successfully", data: medicines[medicineIndex] });
      } catch (error) {
        if (error.statusCode) return sendJson(res, error.statusCode, { success: false, message: error.message });
        console.error("Medicine operation failed:", error);
        return sendJson(res, 500, { success: false, message: "Unable to complete medicine operation" });
      }
    }
  }

  return sendJson(res, 404, { success: false, message: "Route not found" });
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error("Unhandled request error:", error);
    if (!res.headersSent) sendJson(res, 500, { success: false, message: "Internal server error" });
    else res.destroy(error);
  });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Server is running at http://localhost:${PORT}`));
}

module.exports = { server, handleRequest, validateMedicine };
