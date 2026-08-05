import React, { useState } from 'react'
import { X, Send } from 'lucide-react'
import { useSelector } from 'react-redux'
import { useAuth } from '@clerk/clerk-react'
import api from '../api/axios'
import toast from 'react-hot-toast'

const ShareModal = ({ post, onClose, onShared }) => {
  const currentUser = useSelector((state) => state.user.value)
  const { getToken } = useAuth()
  const [shareText, setShareText] = useState('')
  const [sharing, setSharing] = useState(false)

  const user = currentUser || {}
  const originalPost = post?.shareOfPost || post

  const handleShare = async () => {
    if (sharing) return
    setSharing(true)
    try {
      const token = await getToken()
      const { data } = await api.post(
        `/api/post/${originalPost._id}/share`,
        { shareText },
        { headers: { Authorization: `Bearer ${token}` } }
      )

if (data.success) {
        toast.success('Publication partagée avec succès')
        if (onShared) onShared(data.post)
        onClose()
      } else {
        // Afficher la vraie erreur provenant du backend
        toast.error(data.message || data.error || 'Erreur lors du partage')
      }
    } catch (error) {
      console.error('Erreur lors du partage:', error)
      const backendMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Erreur lors du partage'
      toast.error(backendMsg)
    } finally {
      setSharing(false)
    }
  }

  const mediaUrl =
    originalPost?.media_urls?.[0] ||
    originalPost?.image_urls?.[0] ||
    originalPost?.video_urls?.[0] ||
    null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="font-semibold text-gray-800">Partager</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenu de la modal */}
        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Utilisateur connecté */}
          <div className="flex items-center gap-3">
            <img
              src={user.profile_picture || user.profilePicture || user.image || '/default-avatar.png'}
              alt={user.full_name || 'Utilisateur'}
              className="w-10 h-10 rounded-full object-cover"
            />
            <div>
              <p className="font-medium text-gray-800">{user.full_name || 'Vous'}</p>
              <p className="text-sm text-gray-500">Partager sur votre profil</p>
            </div>
          </div>

          {/* Champ de texte */}
          <textarea
            value={shareText}
            onChange={(e) => setShareText(e.target.value)}
            placeholder="Dites quelque chose à propos de cette publication..."
            rows={3}
            className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />

          {/* Aperçu du post original */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 p-3 bg-gray-50">
              <img
                src={
                  originalPost?.user?.profile_picture ||
                  originalPost?.user?.profilePicture ||
                  originalPost?.user?.image ||
                  '/default-avatar.png'
                }
                alt={originalPost?.user?.full_name || 'Auteur'}
                className="w-8 h-8 rounded-full object-cover"
              />
              <div>
                <p className="text-sm font-medium text-gray-800">
                  {originalPost?.user?.full_name || 'Utilisateur'}
                </p>
                <p className="text-xs text-gray-500">Publication originale</p>
              </div>
            </div>

            {originalPost?.content && (
              <p className="p-3 text-sm text-gray-700 whitespace-pre-wrap line-clamp-3">
                {originalPost.content}
              </p>
            )}

            {mediaUrl && (
              <div className="w-full bg-gray-100 flex items-center justify-center">
                {/\.(mp4|webm|mov|avi|mkv)$/i.test(mediaUrl) ? (
                  <video src={mediaUrl} className="max-h-64 w-full object-contain" controls />
                ) : (
                  <img
                    src={mediaUrl}
                    alt="Aperçu de la publication"
                    className="max-h-64 w-full object-contain"
                  />
                )}
              </div>
            )}
          </div>

          {/* Bouton Partager maintenant */}
          <button
            onClick={handleShare}
            disabled={sharing}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl transition-colors"
          >
            {sharing ? (
              <>
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Partage en cours...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Partager maintenant
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ShareModal
