import { createRoot } from 'react-dom/client';
import '../../index.css';

// Nạp CSS theo đúng thứ tự của src/main.jsx để trang hiện ra giống hệt.
Promise.all([import('../../styles/culinary.css'), import('../../styles/culinary-land.css')])
  .then(() => import('./PreviewPage.jsx'))
  .then(({ default: PreviewPage }) => createRoot(document.getElementById('root')).render(<PreviewPage />));
