import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '@clerk/clerk-react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import api from '../api/axios'
import moment from 'moment'
import { subscribeToAppSync } from '../services/appSync.js'
import { getRealtimeSocket } from '../services/socket.js'
import { openProfile } from '../features/navigation/navigationSlice.js'
import { Bell, Trash2, CheckCheck } from 'lucide-react'

const NotificationsBell = () => {
  const { getToken, userId } = useAuth()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true)
      const token = await getToken()
      const { data } = await api.get('/api/notification', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (data.success) {
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      }
    } catch (error) {
      console.error('Erreur lors de la récupération des notifications:', error)
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    fetchNotifications()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getToken])

  // Rafraîchir les notifications à chaque événement app-sync
  useEffect(() => {
    const unsubscribe = subscribeToAppSync(() => {
      fetchNotifications()
    })
    return unsubscribe
  }, [fetchNotifications])

  // Abonnement temps réel aux notifications via socket
  useEffect(() => {
    const socket = getRealtimeSocket()
    if (!socket) return

    const handleNew = () => fetchNotifications()
    const handleRead = () => fetchNotifications()
    const handleReadAll = () => fetchNotifications()
    const handleDeleted = () => fetchNotifications()

    socket.on('notification:new', handleNew)
    socket.on('notification:read', handleRead)
    socket.on('notification:read-all', handleReadAll)
    socket.on('notification:deleted', handleDeleted)

    return () => {
      socket.off('notification:new', handleNew)
      socket.off('notification:read', handleRead)
      socket.off('notification:read-all', handleReadAll)
      socket.off('notification:deleted', handleDeleted)
    }
  }, [fetchNotifications])

  // Fermer le menu au clic extérieur
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const markAllRead = async () => {
    try {
      const token = await getToken()
      await api.put('/api/notification/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    } catch (error) {
      console.error('Erreur lors du marquage des notifications:', error)
    }
  }

  const markRead = async (notification) => {
    if (notification.read) return
    try {
      const token = await getToken()
      await api.put(`/api/notification/${notification._id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === notification._id ? { ...n, read: true } : n
        )
      )
      setUnreadCount((c) => Math.max(0, c - 1))
    } catch (error) {
      console.error('Erreur lors du marquage de la notification:', error)
    }
  }

  const handleDelete = async (e, notificationId) => {
    e.stopPropagation()
    try {
      const token = await getToken()
      const { data } = await api.delete(`/api/notification/${notificationId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (data.success) {
        const removed = notifications.find((n) => n._id === notificationId)
        setNotifications((prev) => prev.filter((n) => n._id !== notificationId))
        if (removed && !removed.read) {
          setUnreadCount((c) => Math.max(0, c - 1))
        }
      }
    } catch (error) {
      console.error('Erreur lors de la suppression de la notification:', error)
    }
  }

  const handleClick = (notification) => {
    markRead(notification)
    setOpen(false)

    const actorUserId =
      notification.actor?._id || notification.actorId || null

    // Notifications liées à un profil → ouvrir le profil de l'acteur
    if (notification.type === 'follow' && actorUserId) {
      dispatch(openProfile(actorUserId))
      navigate('/profil/view')
      return
    }

    // Notifications liées à un post → naviguer vers le fil d'actualité
    navigate('/')
  }

  const handleToggle = () => {
    const nextOpen = !open
    setOpen(nextOpen)
    if (nextOpen) {
      fetchNotifications()
    }
  }

  const getActorName = (notification) => {
    return (
      notification.actor?.full_name ||
      notification.actor?.username ||
      'Utilisateur'
    )
  }

  const getActorAvatar = (notification) => {
    return (
      notification.actor?.profile_picture ||
      notification.actor?.profilePicture ||
      notification.actor?.image ||
      '/default-avatar.png'
    )
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* Cloche */}
      <div
        className="bg-white p-4 rounded-md shadow flex items-center gap-3 hover:shadow-md transition-shadow cursor-pointer"
        onClick={handleToggle}
      >
        <div className="relative">
          <Bell className="w-6 h-6 text-slate-600" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-4 h-4 px-1 flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
        <span className="text-sm font-medium text-slate-700">Notifications</span>
      </div>

      {/* Panneau des notifications */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3 h-3" /> Tout marquer comme lu
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="flex justify-center py-8">
                <svg className="animate-spin w-6 h-6 text-blue-500" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : notifications.length === 0 ? (
              <p className="text-center text-sm text-gray-500 py-8">
                Aucune notification pour le moment.
              </p>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  onClick={() => handleClick(notification)}
                  className={`px-4 py-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer flex items-start gap-3 group ${
                    !notification.read ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <img
                    src={getActorAvatar(notification)}
                    alt={getActorName(notification)}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                    onError={(e) => { e.currentTarget.src = '/default-avatar.png' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${notification.read ? 'text-gray-700' : 'text-gray-900 font-medium'}`}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {moment(notification.createdAt).fromNow()}
                    </p>
                  </div>
                  {!notification.read && (
                    <span className="mt-1.5 block w-2.5 h-2.5 bg-blue-500 rounded-full shrink-0" />
                  )}
                  <button
                    onClick={(e) => handleDelete(e, notification._id)}
                    className="hidden group-hover:flex items-center p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 shrink-0"
                    aria-label="Supprimer la notification"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationsBell
