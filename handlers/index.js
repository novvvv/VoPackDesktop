const setupDeckHandlers = require('./deckHandlers');
const setupPackHandlers = require('./packHandlers');
const setupCardHandlers = require('./cardHandlers');
const setupCSVHandlers = require('./csvHandlers');
const setupGalleryHandlers = require('./galleryHandlers');

function setupAllHandlers() {
  setupDeckHandlers();
  setupPackHandlers();
  setupCardHandlers();
  setupCSVHandlers();
  setupGalleryHandlers();
}

module.exports = setupAllHandlers;

