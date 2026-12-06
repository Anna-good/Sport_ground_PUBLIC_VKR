import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/600.css';
import './styles/index.scss';
import { App } from './App';
import { startOfflineSupport } from './offline';

createRoot(document.getElementById('root') as HTMLElement).render(createElement(App));

startOfflineSupport();
