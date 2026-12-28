const fs = require("fs");
const path = require("path");

const medicinesFilePath = path.join(__dirname, "../data/medicines.json");

async function readMedicines() {
  try {
    const data = await fs.promises.readFile(medicinesFilePath, "utf8");
    const medicines = JSON.parse(data);
    if (!Array.isArray(medicines)) throw new Error("Medicine data must be a JSON array");
    return medicines;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeMedicines(medicines) {
  if (!Array.isArray(medicines)) throw new TypeError("Medicines must be an array");
  await fs.promises.mkdir(path.dirname(medicinesFilePath), { recursive: true });
  const temporaryPath = `${medicinesFilePath}.${process.pid}.tmp`;
  await fs.promises.writeFile(temporaryPath, `${JSON.stringify(medicines, null, 2)}\n`, "utf8");
  await fs.promises.rename(temporaryPath, medicinesFilePath);
}

module.exports = { readMedicines, writeMedicines };
