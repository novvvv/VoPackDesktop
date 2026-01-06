import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { deckAPI, packAPI } from './api';
import { formatDate } from './utils';
import App from './App';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);

