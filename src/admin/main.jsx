import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AdminRoot from './AdminRoot.jsx';
import './admin.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AdminRoot />
  </StrictMode>
);
