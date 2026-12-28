
const http = require("http");
const crypto = require("crypto");

const {
  readMedicines,
  writeMedicines,
} = require("./utils/helpers");

const PORT = 5000;

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  // GET /
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200);

    return res.end(
      JSON.stringify({
        success: true,
        message: "Welcome to Pharmacy File Manager API!",
      })
    );
  }

  // GET /api/medicines
  if (req.method === "GET" && req.url === "/api/medicines") {
    try {
      const medicines = await readMedicines();

      res.writeHead(200);

      return res.end(
        JSON.stringify({
          success: true,
          message: "Medicines fetched successfully",
          data: medicines,
        })
      );
    } catch (error) {
      console.error(error);

      res.writeHead(500);

      return res.end(
        JSON.stringify({
          success: false,
          message: "Unable to read medicines",
        })
      );
    }
  }

  // POST /api/medicines
  if (req.method === "POST" && req.url === "/api/medicines") {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk.toString();
    });

    req.on("end", async () => {
      try {
        const medicineData = JSON.parse(body);

        if (
          !medicineData.name ||
          !medicineData.strength ||
          !medicineData.category ||
          typeof medicineData.price !== "number" ||
          medicineData.price < 0
        ) {
          res.writeHead(400);

          return res.end(
            JSON.stringify({
              success: false,
              message: "Please provide valid medicine details",
            })
          );
        }

        const medicines = await readMedicines();

        const newMedicine = {
          id: crypto.randomUUID(),
          ...medicineData,
          createdAt: new Date().toISOString(),
        };

        medicines.push(newMedicine);

        await writeMedicines(medicines);

        res.writeHead(201);

        res.end(
          JSON.stringify({
            success: true,
            message: "Medicine added successfully",
            data: newMedicine,
          })
        );
      } catch (error) {
        console.error(error);

        res.writeHead(400);

        res.end(
          JSON.stringify({
            success: false,
            message: "Invalid JSON or unable to save medicine",
          })
        );
      }
    });

    return;
  }

  // Route not found
  res.writeHead(404);

  return res.end(
    JSON.stringify({
      success: false,
      message: "Route not found",
    })
  );
});

server.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
