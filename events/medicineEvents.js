const { EventEmitter } = require("events");

const medicineEvents = new EventEmitter();
medicineEvents.setMaxListeners(20);

module.exports = medicineEvents;
