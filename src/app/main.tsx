import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import { App } from './App';
import { applyLook } from './theme';
import { mountSprite } from '../lib/marks';
import { PREVIEW, S, save } from '../lib/store';
import { isDesktopApp, isFramed, isPhoneApp } from '../lib/platform';

if (PREVIEW) document.documentElement.style.setProperty('--top', '46px');
applyLook(); mountSprite(); if (!PREVIEW) { try { localStorage.removeItem('mahi.font'); } catch { /* storage is off */ } if (S().set.onboarded) save(); }
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
if (!PREVIEW && import.meta.env.PROD && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !isPhoneApp() && !isDesktopApp() && !isFramed()) navigator.serviceWorker.register(new URL('../sw.js', location.href)).catch(() => {});
