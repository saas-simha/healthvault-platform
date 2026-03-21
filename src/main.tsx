import React from 'react'
import ReactDOM from 'react-dom/client'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <div style={{
      minHeight: '100vh',
      background: '#0f172a',
      color: '#e2e8f0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Inter, system-ui, sans-serif',
      textAlign: 'center',
      padding: '2rem'
    }}>
      <div>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⚕️ MediVault HOS</h1>
        <p style={{ fontSize: '1.2rem', color: '#94a3b8', marginBottom: '2rem' }}>
          Hospital Operating System
        </p>
        <p style={{ color: '#64748b', maxWidth: '500px', lineHeight: 1.6 }}>
          This is a Flask backend application. The live system runs on cPanel.<br />
          Visit your production URL to access the full dashboard.
        </p>
        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="https://medivault.gsrtechnologicals.com" target="_blank" rel="noopener"
            style={{ padding: '12px 24px', background: '#3b82f6', color: '#fff', borderRadius: '8px', textDecoration: 'none', fontWeight: 600 }}>
            Open Production
          </a>
          <a href="https://medivault.gsrtechnologicals.com/api/health" target="_blank" rel="noopener"
            style={{ padding: '12px 24px', border: '1px solid #334155', color: '#94a3b8', borderRadius: '8px', textDecoration: 'none' }}>
            API Health Check
          </a>
        </div>
      </div>
    </div>
  </React.StrictMode>
)
