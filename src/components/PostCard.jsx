import React, { useState, useEffect } from 'react'
import { BadgeCheck, Heart, MessageCircle, Share2, Trash2 } from 'lucide-react'
import moment from 'moment'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@clerk/clerk-react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { openProfile } from '../features/navigation/navigationSlice.js'

const PostCard = ({ post }) => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const currentUser = useSelector((state) => state.user.value)
  const { getToken, userId } = useAuth()

  // Gestion des likes
  const [likes, setLikes] = useState(Array.isArray(post.likes_count) ? post.likes_count : [])
  const [isLiking, setIsLiking] = useState(false)

  useEffect(() => {
    if (Array.isArray(post.likes_count)) {
      setLikes(post.likes_count)
    }
  }, [post.likes_count])

  const refreshPostData = async () => {
    try {
      const token = await getToken()
      const { data } = await api.get(`/api/post/${post._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success && data.post) {
        setLikes(Array.isArray(data.post.likes_count) ? data.post.likes_count : [])
      }
    } catch (error) {
      console.error('Erreur lors du rafraîchissement du post:', error)
    }
  }

  const handleLike = async () => {
    if (isLiking) return
    setIsLiking(true)
    try {
      const token = await getToken()
      const currentUserId = currentUser?._id || userId
      if (!currentUserId) return toast.error('Utilisateur non connecté')

      const { data } = await api.post(`/api/post/${post._id}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (data.success) {
        await refreshPostData()
      } else {
        toast.error(data.message || 'Erreur lors du like')
      }
    } catch (error) {
      console.error('Erreur like:', error)
      toast.error(error.response?.data?.message || 'Erreur lors du like')
    } finally {
      setIsLiking(false)
    }
  }

  // Suppression du post
  const handleDelete = async () => {
    try {
      if (!window.confirm('Supprimer ce post ?')) return
      const token = await getToken()
      const { data } = await api.delete(`/api/post/${post._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        toast.success('Post supprimé')
        window.location.reload()
      } else {
        toast.error(data.message || 'Suppression échouée')
      }
    } catch (error) {
      console.error('Erreur suppression:', error)
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression')
    }
  }

  // --- AUTRES ---
  const currentUserId = currentUser?._id || userId
  const isLiked = currentUserId && likes.includes(currentUserId)
  const isOwner = post?.user?._id === currentUserId

  const postWithHashtags = post.content
    ? post.content.replace(/#(\w+)/g, '<span class="text-indigo-500 cursor-pointer">#$1</span>')
    : ''

  const handleHashtagClick = (e) => {
    if (e.target.tagName === 'SPAN' && e.target.className.includes('text-indigo-500')) {
      const hashtag = e.target.textContent.replace('#', '')
      navigate(`/hashtag/${hashtag}`)
    }
  }

  const getMediaLayout = () => {
    const count =
      post.media_urls?.length || post.image_urls?.length || post.video_urls?.length || 0
    if (count === 1) return 'single-media'
    if (count === 2) return 'two-media'
    if (count >= 3) return 'multiple-media'
    return 'no-media'
  }

  const mediaLayout = getMediaLayout()

  return (
    <div className='bg-white rounded-xl shadow p-4 space-y-4 w-full max-w-2xl'>
      {/* En-tête */}
      <div className='flex items-start justify-between'>
        <div
          onClick={() => {
            dispatch(openProfile(post.user._id))
            navigate('/profil/view')
          }}
          className='inline-flex items-center gap-3 cursor-pointer'
        >
          <img
            src={post.user.profile_picture || '/default-avatar.png'}
            alt={post.user.full_name || 'Utilisateur'}
            className='w-10 h-10 rounded-full shadow object-cover'
          />
          <div>
            <div className='flex items-center space-x-1'>
              <span className='font-medium'>{post.user.full_name || 'Utilisateur'}</span>
              {post.user.isVerified && <BadgeCheck className='w-4 h-4 text-blue-500' />}
            </div>
            <div className='text-sm text-gray-500'>
              @{post.user.username} · {moment(post.createdAt).fromNow()}
            </div>
          </div>
        </div>

        {/* Bouton de suppression */}
        {isOwner && (
          <button
            onClick={handleDelete}
            className='p-2 rounded-full border border-red-200 text-red-500 
                       hover:text-white hover:bg-red-500 transition-all duration-200'
            aria-label='Supprimer le post'
            title='Supprimer le post'
          >
            <Trash2 className='w-5 h-5' />
          </button>
        )}
      </div>

      {/* Contenu texte */}
      {post.content && (
        <div
          className='text-gray-800 text-sm whitespace-pre-wrap'
          dangerouslySetInnerHTML={{ __html: postWithHashtags }}
          onClick={handleHashtagClick}
        />
      )}

      {/* Médias (images & vidéos) */}
      {(post.media_urls?.length > 0 ||
        post.image_urls?.length > 0 ||
        post.video_urls?.length > 0) && (
        <div className={`w-full ${mediaLayout === 'single-media' ? 'max-w-full' : ''}`}>
          <div
            className={`grid gap-2 ${
              mediaLayout === 'single-media'
                ? 'grid-cols-1'
                : mediaLayout === 'two-media'
                ? 'grid-cols-2'
                : 'grid-cols-2'
            }`}
          >
            {(post.media_urls || post.image_urls || post.video_urls).map((media, index) => {
              const url = media.url || media 
              const isVideo = /\.(mp4|webm|mov|avi|mkv)$/i.test(url)
              return (
                <div
                  key={index}
                  className={`w-full flex justify-center items-center bg-gray-100 rounded-lg overflow-hidden ${
                    mediaLayout === 'single-media' ? 'min-h-[300px]' : 'min-h-[200px]'
                  }`}
                >
                  {isVideo ? (
                    <video
                      src={url}
                      controls
                      className='w-full h-full max-w-full max-h-[600px] object-contain'
                      playsInline
                    />
                  ) : (
                    <img
                      src={url}
                      alt={`post-media-${index}`}
                      className='w-full h-full max-w-full max-h-[600px] object-contain'
                      loading='lazy'
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Actions (like, comment, share) */}
      <div className='flex items-center gap-4 text-gray-600 text-sm pt-2 border-t border-gray-200'>
        {/* Like */}
        <div className='flex items-center gap-1'>
          <Heart
            onClick={handleLike}
            className={`w-5 h-5 cursor-pointer transition-all duration-200 ${
              isLiked
                ? 'text-red-500 fill-red-500 scale-110'
                : 'hover:text-red-500 hover:scale-110'
            } ${isLiking ? 'opacity-50' : ''}`}
          />
          <span>{likes.length}</span>
        </div>

        {/* Commentaires */}
        <div
          className='flex items-center gap-1 cursor-pointer hover:text-blue-500'
          onClick={() => navigate(`/post/${post._id}`)}
        >
          <MessageCircle className='w-5 h-5' />
          <span>{post.comments_count || 0}</span>
        </div>

        {/* Partages */}
        <div className='flex items-center gap-1 cursor-pointer hover:text-green-500'>
          <Share2 className='w-5 h-5' />
          <span>{post.shares_count || 0}</span>
        </div>
      </div>
    </div>
  )
}

export default PostCard
