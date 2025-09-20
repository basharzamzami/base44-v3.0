import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token')
    const tenantId = localStorage.getItem('tenantId')
    
    if (token && tenantId) {
      // Set user data from localStorage
      setUser({ tenant_id: parseInt(tenantId) })
      setIsAuthenticated(true)
    }
    
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', {
        email,
        password
      })
      
      const { access_token, tenant_id } = response.data
      
      // Store token and tenant ID
      localStorage.setItem('token', access_token)
      localStorage.setItem('tenantId', tenant_id.toString())
      
      // Set user data
      setUser({ tenant_id: parseInt(tenant_id) })
      setIsAuthenticated(true)
      
      return { success: true }
    } catch (error) {
      console.error('Login error:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Login failed. Please try again.' 
      }
    }
  }

  const register = async (tenantData, userData) => {
    try {
      const response = await api.post('/auth/register', {
        tenant: tenantData,
        user: userData
      })
      
      const { access_token, tenant_id } = response.data
      
      // Store token and tenant ID
      localStorage.setItem('token', access_token)
      localStorage.setItem('tenantId', tenant_id.toString())
      
      // Set user data
      setUser({ tenant_id: parseInt(tenant_id) })
      setIsAuthenticated(true)
      
      return { success: true }
    } catch (error) {
      console.error('Registration error:', error)
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Registration failed. Please try again.' 
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('tenantId')
    setUser(null)
    setIsAuthenticated(false)
  }

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}