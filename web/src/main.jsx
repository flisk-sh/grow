import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import {createRoot} from 'react-dom/client';
import {LookProvider} from '../kit/look.tsx';
import {SessionProvider} from '../kit/session.tsx';
import './app.css';
import App from './App.jsx';

// The server's page has a field that can be typed in before the app arrives: keep the words and the cursor.
const early = document.querySelector('.url-skeleton input');
if (early && window.__BOOT__) Object.assign(window.__BOOT__, {typed: early.value, focus: early === document.activeElement});

// Nobody signs in from the menu: the account is in the header of flisk.si.
createRoot(document.getElementById('root')).render(<SessionProvider hasSignIn={false}><LookProvider slug="grow"><App /></LookProvider></SessionProvider>);
