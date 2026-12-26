import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import './landing.css';
import { mountSprite } from '../lib/marks';
import { Landing } from './Landing';

mountSprite();
createRoot(document.getElementById('root')!).render(<StrictMode><Landing /></StrictMode>);
