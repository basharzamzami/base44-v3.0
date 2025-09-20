import React from 'react'

function SimpleApp() {
  return (
    <div style={{ 
      padding: '20px', 
      backgroundColor: '#f0f0f0', 
      minHeight: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ color: '#333' }}>Base44 - Simple Test</h1>
      <p>If you can see this, React is working!</p>
      <div style={{ 
        backgroundColor: '#1890ff', 
        color: 'white', 
        padding: '10px', 
        borderRadius: '5px',
        marginTop: '20px'
      }}>
        React is rendering successfully!
      </div>
    </div>
  )
}

export default SimpleApp
