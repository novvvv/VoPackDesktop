const setupDeckHandlers = require('./deckHandlers');
const setupPackHandlers = require('./packHandlers');
const setupCardHandlers = require('./cardHandlers');

function setupAllHandlers() {
  setupDeckHandlers();
  setupPackHandlers();
  setupCardHandlers();
}

module.exports = setupAllHandlers;

