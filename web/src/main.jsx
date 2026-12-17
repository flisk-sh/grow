import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './app.css';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {themes, defaultThemeSlug} from '../astryx-themes.js';
import App from './App.jsx';

// The server's page has a field that can be typed in before the app arrives: keep the words and the cursor.
const early = document.querySelector('.url-skeleton input');
if (early && window.__BOOT__) Object.assign(window.__BOOT__, {typed: early.value, focus: early === document.activeElement});

createRoot(document.getElementById('root')).render(<Theme theme={themes[defaultThemeSlug]} mode="system"><App /></Theme>);
