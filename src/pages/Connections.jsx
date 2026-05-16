import { useEffect, useState } from 'react'
import { User, UserPlus, UserCheck, UserRoundPen, MessageSquare, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useAuth } from '@clerk/clerk-react'
import api from '../api/axios.js'
import { toast } from 'react-hot-toast'
import { notifyMessagesChanged } from '../services/messages.js'
import { openChat, openProfile } from '../features/navigation/navigationSlice.js'

const Connections = () => {
  const [currentTab, setCurrentTab] = useState('Followers')
  const [localConnections, setLocalConnections] = useState([])
  const [localFollowers, setLocalFollowers] = useState([])
  const [localFollowing, setLocalFollowing] = useState([])
  const [localPending, setLocalPending] = useState([])
  const [removingUserIds, setRemovingUserIds] = useState([])

  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { getToken } = useAuth()
  const { connections, followers, following, pendingConnections } = useSelector((state) => state.connections)

  // Synchroniser Redux vers local state
  useEffect(() => {
    setLocalConnections(connections || [])
    setLocalFollowers(followers || [])
    setLocalFollowing(following || [])
    setLocalPending(pendingConnections || [])
  }, [connections, followers, following, pendingConnections])

  const dataArray = [
    { label: 'Connections', value: localConnections, icon: <UserPlus className="w-6 h-6 text-blue-500" /> },
    { label: 'Followers', value: localFollowers, icon: <User className="w-6 h-6 text-green-500" /> },
    { label: 'Following', value: localFollowing, icon: <UserCheck className="w-6 h-6 text-purple-500" /> },
    { label: 'Pending', value: localPending, icon: <UserRoundPen className="w-6 h-6 text-orange-500" /> }
  ]

  // Fonction pour supprimer un utilisateur avec animation
  const removeUserWithAnimation = (userId, listSetter) => {
    setRemovingUserIds(prev => [...prev, userId])
    setTimeout(() => {
      listSetter(prev => prev.filter(u => u._id !== userId))
      setRemovingUserIds(prev => prev.filter(id => id !== userId))
    }, 300)
  }

  // Désabonnement
  const unfollowUser = async (userId) => {
    try {
      const token = await getToken()
      const { data } = await api.post('/api/user/unfollow', { id: userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        toast.success('Utilisateur désabonné avec succès')
        removeUserWithAnimation(userId, setLocalFollowing)
        removeUserWithAnimation(userId, setLocalConnections)
        removeUserWithAnimation(userId, setLocalPending)
      } else {
        toast.error(data.message || 'Erreur lors du désabonnement')
      }
    } catch (error) {
      console.error('Erreur unfollowUser:', error.response?.data || error.message)
      toast.error(error.response?.data?.message || 'Erreur lors du désabonnement')
    }
  }

  // Accepter une connexion
  const acceptConnection = async (userId) => {
    try {
      const token = await getToken()
      const { data } = await api.post('/api/user/accept', { id: userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        toast.success('Utilisateur accepté avec succès')
        const acceptedUser = localPending.find(u => u._id === userId)
        if (acceptedUser) {
          setLocalConnections(prev => {
            if (prev.some(u => u._id === userId)) return prev
            return [...prev, acceptedUser]
          })
          removeUserWithAnimation(userId, setLocalPending)
        }
        notifyMessagesChanged({
          type: 'connection-accepted',
          conversationUserId: userId,
        })
      } else {
        toast.error(data.message || 'Erreur lors de l\'acceptation')
      }
    } catch (error) {
      console.error('Erreur acceptConnection:', error.response?.data || error.message)
      toast.error(error.response?.data?.message || 'Erreur lors de l\'acceptation')
    }
  }

  // Supprimer une connexion
  const deleteConnectionUser = async (userId) => {
    try {
      const token = await getToken()
      const { data } = await api.post('/api/user/delete-connection', { id: userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        toast.success('Connexion supprimée avec succès')
        removeUserWithAnimation(userId, setLocalConnections)
        removeUserWithAnimation(userId, setLocalFollowers)
        removeUserWithAnimation(userId, setLocalFollowing)
        removeUserWithAnimation(userId, setLocalPending)
      } else {
        toast.error(data.message || 'Erreur lors de la suppression')
      }
    } catch (error) {
      console.error('Erreur deleteConnectionUser:', error.response?.data || error.message)
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression')
    }
  }

  const currentData = dataArray.find(item => item.label === currentTab)?.value || []

  return (
    <div className='min-h-screen relative bg-slate-50'>
      <div className='mx-auto max-w-6xl p-8'>
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-slate-900 mb-2'>Connexions</h1>
          <p className='text-slate-600'>Gérez votre réseau et découvrez de nouvelles connexions.</p>
        </div>

        <div className='mb-8 flex flex-wrap gap-6'>
          {dataArray.map((item, index) => (
            <div key={index} className='flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition cursor-pointer'>
              {item.icon}
              <div>
                <h2 className='font-medium text-slate-900'>{item.label}</h2>
                <p className='text-sm text-slate-500'>{item.value?.length || 0} utilisateurs</p>
              </div>
            </div>
          ))}
        </div>

        <div className='inline-flex flex-wrap items-center border border-gray-200 rounded-md p-1 bg-white shadow-sm'>
          {dataArray.map((tab) => (
            <button
              key={tab.label}
              className={`flex items-center gap-2 px-3 py-1 rounded-md cursor-pointer transition-colors ${
                currentTab === tab.label ? 'bg-white font-medium text-black' : 'text-gray-500 hover:text-black'
              }`}
              onClick={() => setCurrentTab(tab.label)}
            >
              {tab.icon}
              <span className='ml-1'>{tab.label}</span>
              {tab.value?.length > 0 && <span className='ml-1 text-xs text-gray-500'>({tab.value.length})</span>}
            </button>
          ))}
        </div>

        <div className='flex flex-wrap gap-6 mt-6'>
          {currentData.length > 0 ? (
            currentData.map(user => {
              const isRemoving = removingUserIds.includes(user._id)
              return (
                <div 
                  key={user._id} 
                  className={`flex flex-col sm:flex-row items-center gap-4 bg-white border border-gray-200 rounded-lg p-4 shadow-sm w-full
                             transform transition-all duration-300 ease-in-out ${isRemoving ? 'opacity-0 scale-95 h-0 p-0 m-0' : ''}`}
                >
                  <img 
                    src={user.profile_picture || '/default-avatar.png'} 
                    alt={user.full_name} 
                    className='w-14 h-14 rounded-full object-cover' 
                  />
                  <div className='flex-1 text-center sm:text-left'>
                    <h3 className='font-medium text-slate-900'>{user.full_name}</h3>
                    <p className='text-sm text-slate-500'>@{user.username}</p>
                    <p className='text-sm text-gray-600'>
                      {user.bio ? `${user.bio.slice(0, 30)}...` : 'Aucune biographie'}
                    </p>
                  </div>

                  <div className='flex flex-col sm:flex-row gap-2 w-full sm:w-auto'>
                    <button 
                      onClick={() => {
                        dispatch(openProfile(user._id))
                        navigate('/profil/view')
                      }}
                      className='w-full sm:w-auto p-2 text-sm rounded bg-gradient-to-r from-blue-500 to-purple-500 
                                 hover:from-purple-700 hover:to-blue-800 active:scale-95 transition text-white cursor-pointer'
                    >
                      Voir le profil
                    </button>

                    {currentTab === 'Following' && (
                      <button 
                        onClick={() => unfollowUser(user._id)} 
                        className='w-full sm:w-auto p-2 text-sm rounded bg-slate-100 hover:bg-slate-200 text-black active:scale-95 transition cursor-pointer'
                      >
                        Se désabonner
                      </button>
                    )}

                    {currentTab === 'Pending' && (
                      <button 
                        onClick={() => acceptConnection(user._id)} 
                        className='w-full sm:w-auto p-2 text-sm rounded bg-slate-100 hover:bg-slate-200 text-black active:scale-95 transition cursor-pointer'
                      >
                        Accepter
                      </button>
                    )}

                    {currentTab === 'Connections' && (
                      <>
                        <button 
                          onClick={() => {
                            dispatch(openChat(user._id))
                            navigate('/messages/chat')
                          }}
                          className='flex items-center justify-center gap-1 w-full sm:w-auto p-2 text-sm rounded bg-slate-100 hover:bg-slate-200 text-black active:scale-95 transition cursor-pointer'
                        >
                          <MessageSquare className='w-4 h-4' />
                          Message
                        </button>

                        <button
                          onClick={() => deleteConnectionUser(user._id)}
                          className='w-full sm:w-auto p-2 text-sm rounded bg-red-100 hover:bg-red-200 text-red-600 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1'
                        >
                          <Trash2 className='w-4 h-4' />
                          Supprimer
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })
          ) : (
            <div className='w-full text-center py-8 text-gray-500'>
              Aucun utilisateur dans {currentTab.toLowerCase()}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Connections
