import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AdminRoot from './AdminRoot.jsx';
import { Guard } from './Gate.jsx';
import './styles/base.css';
import './styles/shell.css';
import './styles/forms.css';
import './styles/home.css';
import './styles/gate.css';
import './styles/dialogs.css';
import './styles/preview.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Guard>
      <AdminRoot />
    </Guard>
  </StrictMode>
);
