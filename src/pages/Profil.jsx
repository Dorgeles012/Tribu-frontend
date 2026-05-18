import { useCallback, useEffect, useRef, useState } from 'react'
import Loading from '../components/Loading'
import UserProfileInfo from '../components/UserProfileInfo'
import PostCard from '../components/PostCard'
import { motion as Motion, AnimatePresence } from 'framer-motion'
import ProfilModal from '../components/ProfilModal'
import { useAuth } from '@clerk/clerk-react'
import { useSelector } from 'react-redux'
import api from '../api/axios'
import toast from 'react-hot-toast'

const Profil = () => {
  const currentUser = useSelector((state) => state.user.value)
  const selectedProfileId = useSelector((state) => state.navigation.selectedProfileId)
  const { getToken } = useAuth()
  const [user, setUser] = useState(null)
  const [posts, setPosts] = useState([])
  const [activeTab, setActiveTab] = useState('posts')
  const [showEdit, setShowEdit] = useState(false)
  const [underlineStyle, setUnderlineStyle] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const tabRefs = useRef({})
  const effectiveProfileId = selectedProfileId || currentUser?._id
  const isOwnProfile = Boolean(currentUser?._id && effectiveProfileId === currentUser._id)

  const fetchUser = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    const token = await getToken()

    try {
      if (!effectiveProfileId) {
        if (!currentUser) {
          setIsLoading(false)
          return
        }

        throw new Error('Profil introuvable: aucun identifiant fourni')
      }

      const { data } = await api.post(
        '/api/user/profile',
        { profileId: effectiveProfileId },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (data.success) {
        setUser(data.user)
        setPosts(data.posts)
      } else {
        setError(data.message)
        toast.error(data.message)
      }
    } catch (fetchError) {
      setError(fetchError.message)
      toast.error(fetchError.message)
    } finally {
      setIsLoading(false)
    }
  }, [currentUser, effectiveProfileId, getToken])

  useEffect(() => {
    if (!selectedProfileId && !currentUser) {
      return
    }

    fetchUser()
  }, [selectedProfileId, currentUser, fetchUser])

  useEffect(() => {
    if (tabRefs.current[activeTab]) {
      const tab = tabRefs.current[activeTab]
      setUnderlineStyle({
        width: tab.offsetWidth,
        left: tab.offsetLeft,
      })
    }
  }, [activeTab, user])

  if (isLoading) {
    return <Loading />
  }

  if (error && !user) {
    return (
      <div className="flex h-full items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-4 text-xl text-red-500">!</div>
          <h2 className="mb-2 text-xl font-semibold text-gray-800">Erreur de chargement</h2>
          <p className="mb-4 text-gray-600">{error}</p>
          <button
            onClick={() => {
              setError(null)
              fetchUser()
            }}
            className="rounded-lg bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600"
          >
            Reessayer
          </button>
        </div>
      </div>
    )
  }

  return user ? (
    <div className="relative h-full overflow-y-scroll bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-2xl bg-white shadow">
          <div className="h-40 bg-gradient-to-r from-indigo-200 via-purple-200 to-pink-200 md:h-56">
            {(user.coverPicture || user.cover_photo) && (
              <img src={user.coverPicture || user.cover_photo} alt="" className="h-full w-full object-cover" />
            )}
          </div>

          <UserProfileInfo
            user={user}
            posts={posts}
            isOwnProfile={isOwnProfile}
            setShowEdit={setShowEdit}
          />
        </div>

        <div className="mt-6">
          <div className="relative mx-auto flex max-w-md justify-around rounded-2xl bg-white p-1 shadow">
            {['posts', 'media', 'likes'].map((tab) => (
              <Motion.button
                key={tab}
                ref={(el) => (tabRefs.current[tab] = el)}
                onClick={() => setActiveTab(tab)}
                className={`relative px-4 py-2 font-medium ${
                  activeTab === tab ? 'text-blue-500' : 'text-gray-500'
                }`}
                whileHover={{ scale: 1.1, color: '#3b82f6' }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Motion.button>
            ))}

            <Motion.span
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="absolute bottom-0 h-0.5 bg-blue-500"
              style={{ width: underlineStyle.width, left: underlineStyle.left }}
            />
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'posts' && (
              <Motion.div
                key="posts"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="mt-6 flex flex-col items-center gap-6"
              >
                {posts.map((post) => (
                  <PostCard key={post._id || post.id} post={post} />
                ))}
              </Motion.div>
            )}

            {activeTab === 'media' && (
              <Motion.div
                key="media"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3"
              >
                {posts.filter((post) => post.image_urls && post.image_urls.length > 0).length > 0 ? (
                  posts
                    .filter((post) => post.image_urls && post.image_urls.length > 0)
                    .map((post) =>
                      post.image_urls.map((image, index) => (
                        <a
                          href={image}
                          target="_blank"
                          rel="noopener noreferrer"
                          key={`${post._id || post.id}-${index}`}
                          className="group relative"
                        >
                          <img
                            src={image}
                            alt={`Media ${index + 1}`}
                            className="h-48 w-full rounded-lg object-cover shadow"
                          />
                          <p className="absolute bottom-0 right-0 m-2 rounded-lg bg-black/30 p-1 px-3 text-sm text-white opacity-0 backdrop-blur-xl transition-opacity duration-300 group-hover:opacity-100">
                            Publie le{' '}
                            {new Date(post.createdAt || post.created_at).toLocaleDateString()}
                          </p>
                        </a>
                      ))
                    )
                ) : (
                  <p className="col-span-full text-center text-gray-500">Aucun media disponible.</p>
                )}
              </Motion.div>
            )}

            {activeTab === 'likes' && (
              <Motion.div
                key="likes"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="mt-6 text-center text-gray-500"
              >
                Aucun like disponible.
              </Motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showEdit && (
          <ProfilModal
            setShowEdit={setShowEdit}
            onProfileUpdated={(updatedUser) => setUser(updatedUser)}
          />
        )}
      </AnimatePresence>
    </div>
  ) : null
}

export default Profil
