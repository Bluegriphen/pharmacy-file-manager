const fs = require("fs");
const path = require("path");

// Get the absolute path of medicines.json
const medicineFilePath = path.join(
    __dirname,
    "../data/medicines.json"
);

// Read all medicines 
const reafMedicines = async () => {
    const data = await fs.promises.readFile(
        medicineFilePath,
        "utf-8"
    );

    return JSON.parse(data);
};


//save medicines
const writeMedicines = async(medicines) =>{
    await fs.promises.writeFile(
        medicineFilePath,
        JSON.stringify(medicines, null,2)
    );
};

module.exports = {
    reafMedicines,
    writeMedicines,
}