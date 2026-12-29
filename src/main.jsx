import "./index.css";
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// Solo en el APK de prueba (`vite build --mode apk`). En la web, __APK__ es false y esto no entra en el paquete.
if (__APK__) import('../apk/montar.jsx')
