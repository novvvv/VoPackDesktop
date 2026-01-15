const setupDeckHandlers = require('./deckHandlers');
const setupPackHandlers = require('./packHandlers');
const setupCardHandlers = require('./cardHandlers');
const setupCSVHandlers = require('./csvHandlers');
const setupGalleryHandlers = require('./galleryHandlers');
const setupSystemHandlers = require('./systemHandlers');

function setupAllHandlers() {
  setupDeckHandlers();
  setupPackHandlers();
  setupCardHandlers();
  setupCSVHandlers();
  setupGalleryHandlers();
  setupSystemHandlers();
}

module.exports = setupAllHandlers;

