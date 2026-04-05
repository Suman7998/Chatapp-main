const EventEmitter = require("events");

// Global singleton — controllers emit events, chatSocket listens
const eventBus = new EventEmitter();
eventBus.setMaxListeners(50);

module.exports = eventBus;
