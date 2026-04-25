import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('token')
    if (savedToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`
    }
    return savedToken
  })
  const [loading, setLoading] = useState(true)
  const [geoData, setGeoData] = useState({ ip: '...', city: 'Detecting...', country: '' })

  useEffect(() => {
    fetchGeoData()
    if (token) {
      fetchUser()
    } else {
      setLoading(false)
    }
  }, [token])

  const fetchGeoData = async () => {
    try {
      // 1. Always fetch IP for background security metadata
      const ipResponse = await axios.get('/api/auth/geo')
      const ipData = ipResponse.data

      // Update initial state with IP data
      setGeoData(prev => ({
        ...prev,
        ip: ipData.query,
        city: ipData.city,
        country: ipData.country
      }))

      // 2. Try to get accurate browser location
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            // Reverse geocode using Nominatim (no API key required)
            const reverseRes = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`)
            const address = reverseRes.data.address;
            const city = address.city || address.town || address.village || address.suburb || ipData.city;

            setGeoData(prev => ({
              ...prev,
              city: city,
              country: address.country || ipData.country,
              coords: { lat: latitude, lon: longitude },
              isAccurate: true
            }))
          } catch (err) {
            console.error('Reverse geocoding error:', err)
          }
        }, (error) => {
          console.warn('Geolocation permission denied or error:', error.message)
        });
      }
    } catch (error) {
      console.error('Error fetching geo data:', error)
    }
  }

  const fetchUser = async () => {
    try {
      const response = await axios.get('/api/auth/me')
      setUser(response.data.user)
    } catch (error) {
      console.error('Error fetching user:', error)
      logout()
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    const response = await axios.post('/api/auth/login', { email, password })
    const { token: newToken, user: userData } = response.data
    localStorage.setItem('token', newToken)
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    setToken(newToken)
    setUser(userData)
    return userData
  }

  const register = async (data) => {
    const response = await axios.post('/api/auth/register', data)
    const { token: newToken, user: userData } = response.data
    localStorage.setItem('token', newToken)
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    setToken(newToken)
    setUser(userData)
    return userData
  }

  const logout = () => {
    localStorage.removeItem('token')
    delete axios.defaults.headers.common['Authorization']
    setToken(null)
    setUser(null)
  }

  const updateProfile = async (data) => {
    const response = await axios.put('/api/auth/profile', data)
    setUser(response.data.user)
    return response.data
  }

  const updateBankDetails = async (data) => {
    const response = await axios.put('/api/auth/bank-details', data)
    setUser({ ...user, ...response.data }) // Update local user state with new limits/details
    return response.data
  }

  const setTransactionPin = async (pin, password) => {
    const response = await axios.post('/api/auth/set-pin', { pin, password })
    // Refresh user to get any status updates (e.g. security block reset)
    await fetchUser()
    return response.data
  }

  const value = {
    user,
    geoData,
    token,
    loading,
    login,
    register,
    logout,
    updateProfile,
    updateBankDetails,
    setTransactionPin,
    fetchUser,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isAnalyst: user?.role === 'analyst' || user?.role === 'admin'
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
