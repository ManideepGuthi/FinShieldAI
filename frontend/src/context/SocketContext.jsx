import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const useSocket = () => useContext(SocketContext)

export const SocketProvider = ({ children }) => {
    const { token, isAuthenticated } = useAuth()
    const [socket, setSocket] = useState(null)

    useEffect(() => {
        if (isAuthenticated && token) {
            const newSocket = io(window.location.origin, {
                auth: { token },
                path: '/socket.io'
            })

            setSocket(newSocket)

            return () => {
                newSocket.close()
            }
        }
    }, [isAuthenticated, token])

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    )
}
