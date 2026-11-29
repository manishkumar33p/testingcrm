// import React from 'react';
// import { createRoot } from 'react-dom/client';
// import './styles.css';
// import App from './App';

// createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);



import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register Service Worker
// if ('serviceWorker' in navigator) {
//   window.addEventListener('load', () => {
//     navigator.serviceWorker
//       .register('/service-worker.js')
//       .then((registration) => {
//         console.log(
//           'Service Worker Registered Successfully:',
//           registration.scope
//         );
//       })
//       .catch((error) => {
//         console.error('Service Worker Registration Failed:', error);
//       });
//   });
// }
