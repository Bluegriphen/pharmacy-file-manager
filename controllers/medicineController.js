const { readMedicines, writeMedicines } = require("../utils/helpers");

async function getMedicines() {
  return readMedicines();
}

async function getMedicineById(id) {
  return (await readMedicines()).find((medicine) => medicine.id === id) || null;
}

async function deleteMedicine(id) {
  const medicines = await readMedicines();
  const filtered = medicines.filter((medicine) => medicine.id !== id);
  if (filtered.length === medicines.length) return false;
  await writeMedicines(filtered);
  return true;
}

module.exports = { getMedicines, getMedicineById, deleteMedicine };
