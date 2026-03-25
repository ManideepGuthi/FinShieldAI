import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const useSocket = () => useContext(SocketContext)

export const SocketProvider = ({ children }) => {
    const { token, isAuthenticated, user } = useAuth()
    const [socket, setSocket] = useState(null)

    useEffect(() => {
        if (isAuthenticated && token && user) {
            const newSocket = io(window.location.origin, {
                auth: { token },
                path: '/socket.io'
            })

            newSocket.on('connect', () => {
                console.log('Connected to socket, joining room:', user._id)
                newSocket.emit('join-room', user._id)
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
