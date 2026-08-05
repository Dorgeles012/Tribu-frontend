import React, { useState, useEffect } from 'react'
import { BadgeCheck, Heart, MessageCircle, Share2, Trash2, Send, Pencil, X } from 'lucide-react'
import moment from 'moment'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@clerk/clerk-react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { openProfile } from '../features/navigation/navigationSlice.js'
import ShareModal from './ShareModal.jsx'
import { emitAppSync } from '../services/appSync.js'

const PostCard = ({ post }) => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const currentUser = useSelector((state) => state.user.value)
  const { getToken, userId } = useAuth()

  // Gestion des likes
  const [likes, setLikes] = useState([])
  const [isLiking, setIsLiking] = useState(false)

  // Gestion des commentaires
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [postingComment, setPostingComment] = useState(false)
  const [replyTo, setReplyTo] = useState(null) 
  const [replyText, setReplyText] = useState('')
  const [postingReply, setPostingReply] = useState(false)
const [editingCommentId, setEditingCommentId] = useState(null)
  const [editingText, setEditingText] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState(null)
  const [confirmDeleteComment, setConfirmDeleteComment] = useState(null)

  // Gestion du partage
  const [showShareModal, setShowShareModal] = useState(false)

  // Compteurs
  const [commentsCount, setCommentsCount] = useState(post.comments_count || 0)
  const [sharesCount, setSharesCount] = useState(post.shares_count || 0)

  useEffect(() => {
    if (Array.isArray(post.likes_count)) {
      setLikes(post.likes_count)
    }
    setCommentsCount(post.comments_count || 0)
    setSharesCount(post.shares_count || 0)
  }, [post.likes_count, post.comments_count, post.shares_count])

  const currentUserId = currentUser?._id || userId

  const refreshPostData = async () => {
    try {
      const token = await getToken()
      const { data } = await api.get(`/api/post/${post._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success && data.post) {
        setLikes(Array.isArray(data.post.likes_count) ? data.post.likes_count : [])
        setCommentsCount(data.post.comments_count || 0)
        setSharesCount(data.post.shares_count || 0)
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

  // Charger les commentaires
  const loadComments = async () => {
    setLoadingComments(true)
    try {
      const token = await getToken()
      const { data } = await api.get(`/api/post/${post._id}/comments`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        setComments(data.comments || [])
      } else {
        toast.error(data.message || 'Impossible de charger les commentaires')
      }
    } catch (error) {
      console.error('Erreur chargement commentaires:', error)
      toast.error(error.response?.data?.message || 'Impossible de charger les commentaires')
    } finally {
      setLoadingComments(false)
    }
  }

  const toggleComments = () => {
    if (showComments) {
      setShowComments(false)
      return
    }
    setShowComments(true)
    loadComments()
  }

  // Publier un commentaire
  const handlePublishComment = async () => {
    const trimmed = commentText.trim()
    if (!trimmed) return toast.error('Le commentaire ne peut pas être vide')
    setPostingComment(true)
    try {
      const token = await getToken()
      const { data } = await api.post(
        `/api/post/${post._id}/comments`,
        { content: trimmed },
        { headers: { Authorization: `Bearer ${token}` } }
      )
if (data.success) {
        setComments((prev) => [...prev, data.comment])
        setCommentText('')
        setCommentsCount((c) => c + 1)
        toast.success('Commentaire publié')
        emitAppSync({ domain: 'social', type: 'comment' })
      } else {
        toast.error(data.message || 'Erreur lors de la publication')
      }
    } catch (error) {
      console.error('Erreur publication commentaire:', error)
      toast.error(error.response?.data?.message || 'Erreur lors de la publication')
    } finally {
      setPostingComment(false)
    }
  }

  // Publier une réponse
  const handlePublishReply = async (parentCommentId) => {
    const trimmed = replyText.trim()
    if (!trimmed) return toast.error('La réponse ne peut pas être vide')
    setPostingReply(true)
    try {
      const token = await getToken()
      const { data } = await api.post(
        `/api/post/${post._id}/comments`,
        { content: trimmed, parentCommentId },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
setComments((prev) => [...prev, data.comment])
        setReplyText('')
        setReplyTo(null)
        setCommentsCount((c) => c + 1)
        toast.success('Réponse publiée')
        emitAppSync({ domain: 'social', type: 'reply' })
      } else {
        toast.error(data.message || 'Erreur lors de la publication')
      }
    } catch (error) {
      console.error('Erreur publication réponse:', error)
      toast.error(error.response?.data?.message || 'Erreur lors de la publication')
    } finally {
      setPostingReply(false)
    }
  }

// Liker / ne plus liker un commentaire
  const [likingCommentId, setLikingCommentId] = useState(null)
  const handleLikeComment = async (commentId) => {
    if (likingCommentId === commentId) return
    setLikingCommentId(commentId)
    try {
      const token = await getToken()
      const { data } = await api.post(
        `/api/post/comments/${commentId}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === commentId
              ? { ...c, likes_count: data.likes_count || [] }
              : c
          )
        )
      } else {
        toast.error(data.message || data.error || 'Erreur lors du like')
      }
    } catch (error) {
      console.error('Erreur like commentaire:', error)
      toast.error(
        error.response?.data?.message ||
          error.response?.data?.error ||
          'Erreur lors du like'
      )
    } finally {
      setLikingCommentId(null)
    }
  }

  // Modifier un commentaire
  const handleEditComment = async (commentId) => {
    const trimmed = editingText.trim()
    if (!trimmed) return toast.error('Le commentaire ne peut pas être vide')
    setSavingEdit(true)
    try {
      const token = await getToken()
      const { data } = await api.put(
        `/api/post/comments/${commentId}`,
        { content: trimmed },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
        setComments((prev) =>
          prev.map((c) => (c._id === commentId ? data.comment : c))
        )
        setEditingCommentId(null)
        setEditingText('')
        toast.success('Commentaire modifié')
      } else {
        toast.error(data.message || 'Erreur lors de la modification')
      }
    } catch (error) {
      console.error('Erreur modification commentaire:', error)
      toast.error(error.response?.data?.message || 'Erreur lors de la modification')
    } finally {
      setSavingEdit(false)
    }
  }

// Supprimer un commentaire
  const handleDeleteComment = async (commentId) => {
    setDeletingCommentId(commentId)
    try {
      const token = await getToken()
      const { data } = await api.delete(`/api/post/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        // Supprimer le commentaire et ses réponses
        setComments((prev) => prev.filter((c) => c._id !== commentId && c.parentCommentId !== commentId))
        setCommentsCount((c) => Math.max(0, c - 1))
        toast.success('Commentaire supprimé')
      } else {
        toast.error(data.message || 'Erreur lors de la suppression')
      }
    } catch (error) {
      console.error('Erreur suppression commentaire:', error)
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression')
    } finally {
      setDeletingCommentId(null)
    }
  }

// Gérer le partage
  const handleShared = (sharedPost) => {
    setSharesCount((c) => c + 1)
    emitAppSync({ domain: 'social', type: 'share' })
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

// Séparer commentaires parents et réponses
  const parentComments = comments.filter((c) => !c.parentCommentId)
  const repliesOf = (parentId) => comments.filter((c) => c.parentCommentId === parentId)

  // Convertit la liste des likes d'un commentaire en Set pour vérifier si l'utilisateur a aimé
  const commentLikes = (comment) =>
    new Set(Array.isArray(comment.likes_count) ? comment.likes_count : [])

  const renderCommentItem = (comment) => {
    const isCommentOwner = comment.userId === currentUserId || comment.user?._id === currentUserId
    const isPostOwner = post?.user?._id === currentUserId
    const canModify = isCommentOwner
    const canDelete = isCommentOwner || isPostOwner
    const commentId = comment._id
    const replies = repliesOf(commentId)
    const isReplying = replyTo === commentId
    const isEditing = editingCommentId === commentId

    return (
      <div key={commentId} className="space-y-3">
        <div className="flex gap-3">
          <img
            src={comment.user?.profile_picture || comment.user?.profilePicture || comment.user?.image || '/default-avatar.png'}
            alt={comment.user?.full_name || 'Utilisateur'}
            className="w-8 h-8 rounded-full object-cover shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="bg-gray-100 rounded-2xl px-3 py-2">
              <p className="text-sm font-semibold text-gray-800">
                {comment.user?.full_name || 'Utilisateur'}
              </p>
{isEditing ? (
                <div className="mt-1">
                  <textarea
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    rows={2}
                    className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={() => handleEditComment(commentId)}
                      disabled={savingEdit}
                      className="text-xs bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {savingEdit ? 'Enregistrement...' : 'Enregistrer'}
                    </button>
                    <button
                      onClick={() => { setEditingCommentId(null); setEditingText('') }}
                      className="text-xs bg-gray-200 text-gray-700 px-3 py-1 rounded-lg hover:bg-gray-300"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {comment.content}
                  {comment.edited && (
                    <span className="text-xs text-gray-400 ml-1">(modifié)</span>
                  )}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1 px-1">
              <span className="text-xs text-gray-500">{moment(comment.createdAt).fromNow()}</span>
              {/* Bouton J'aime du commentaire */}
              <button
                onClick={() => handleLikeComment(commentId)}
                disabled={likingCommentId === commentId}
                className={`text-xs font-medium inline-flex items-center gap-1 ${
                  commentLikes(comment).has(currentUserId)
                    ? 'text-blue-600'
                    : 'text-gray-600 hover:text-blue-600'
                }`}
              >
                <Heart className={`w-3 h-3 ${commentLikes(comment).has(currentUserId) ? 'fill-blue-600' : ''}`} />
                J'aime · {commentLikes(comment).size}
              </button>
              <button
                onClick={() => {
                  setReplyTo(isReplying ? null : commentId)
                  setReplyText('')
                }}
                className="text-xs font-medium text-gray-600 hover:text-blue-600"
              >
                Répondre
              </button>
              {canModify && (
                <button
                  onClick={() => {
                    setEditingCommentId(commentId)
                    setEditingText(comment.content)
                  }}
                  className="text-xs font-medium text-gray-600 hover:text-blue-600 inline-flex items-center gap-1"
                >
                  <Pencil className="w-3 h-3" /> Modifier
                </button>
              )}
{canDelete && (
                <button
                  onClick={() => setConfirmDeleteComment(commentId)}
                  disabled={deletingCommentId === commentId}
                  className="text-xs font-medium text-red-500 hover:text-red-700 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Supprimer
                </button>
              )}
            </div>

            {/* Champ réponse */}
            {isReplying && (
              <div className="mt-2 flex gap-2 items-start">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={2}
                  placeholder="Écrire une réponse..."
                  className="flex-1 border border-gray-300 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => handlePublishReply(commentId)}
                  disabled={postingReply}
                  className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-700 disabled:opacity-50"
                  aria-label="Publier la réponse"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Réponses */}
        {replies.length > 0 && (
          <div className="ml-10 space-y-3 border-l-2 border-gray-100 pl-4">
            {replies.map((reply) => renderCommentItem(reply))}
          </div>
        )}
      </div>
    )
  }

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

      {/* Indicateur de partage */}
      {post.shareOfPost && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Share2 className="w-4 h-4" />
          <span>
            {post.sharedBy?.full_name || post.user?.full_name || 'Quelqu\'un'} a partagé la publication de{' '}
            {post.shareOfPost?.user?.full_name || 'un utilisateur'}
          </span>
        </div>
      )}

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

      {/* Aperçu du post partagé */}
      {post.shareOfPost && (
        <div className="border border-gray-200 rounded-xl overflow-hidden cursor-pointer"
          onClick={() => {
            dispatch(openProfile(post.shareOfPost.user?._id || post.shareOfPost.user))
            navigate('/profil/view')
          }}
        >
          <div className="flex items-center gap-2 p-3 bg-gray-50">
            <img
              src={post.shareOfPost.user?.profile_picture || post.shareOfPost.user?.profilePicture || post.shareOfPost.user?.image || '/default-avatar.png'}
              alt={post.shareOfPost.user?.full_name || 'Auteur'}
              className="w-8 h-8 rounded-full object-cover"
            />
            <div>
              <p className="text-sm font-semibold text-gray-800">
                {post.shareOfPost.user?.full_name || 'Utilisateur'}
              </p>
              <p className="text-xs text-gray-500">{moment(post.shareOfPost.createdAt).fromNow()}</p>
            </div>
          </div>
          {post.shareOfPost.content && (
            <p className="p-3 text-sm text-gray-700 whitespace-pre-wrap">{post.shareOfPost.content}</p>
          )}
          {(post.shareOfPost.media_urls?.[0] || post.shareOfPost.image_urls?.[0] || post.shareOfPost.video_urls?.[0]) && (
            <div className="w-full bg-gray-100">
              {(() => {
                const url = post.shareOfPost.media_urls?.[0] || post.shareOfPost.image_urls?.[0] || post.shareOfPost.video_urls?.[0]
                return /\.(mp4|webm|mov|avi|mkv)$/i.test(url) ? (
                  <video src={url} className="max-h-80 w-full object-contain" controls />
                ) : (
                  <img src={url} alt="Aperçu du post partagé" className="max-h-80 w-full object-contain" />
                )
              })()}
            </div>
          )}
        </div>
      )}

      {/* Actions (like, comment, share) */}
      <div className='flex items-center justify-around text-gray-600 text-sm pt-2 border-t border-gray-200'>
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
          onClick={toggleComments}
        >
          <MessageCircle className='w-5 h-5' />
          <span>{commentsCount}</span>
        </div>

        {/* Partages */}
        <div
          className='flex items-center gap-1 cursor-pointer hover:text-green-500'
          onClick={() => setShowShareModal(true)}
        >
          <Share2 className='w-5 h-5' />
          <span>{sharesCount}</span>
        </div>
      </div>

      {/* Zone des commentaires */}
      {showComments && (
        <div className="border-t border-gray-200 pt-4 space-y-4">
          {/* Formulaire de commentaire */}
          <div className="flex gap-3 items-start">
            <img
              src={currentUser?.profile_picture || currentUser?.profilePicture || currentUser?.image || '/default-avatar.png'}
              alt={currentUser?.full_name || 'Vous'}
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
            <div className="flex-1 flex gap-2">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={2}
                placeholder="Écrire un commentaire..."
                className="flex-1 border border-gray-300 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              <button
                onClick={handlePublishComment}
                disabled={postingComment || !commentText.trim()}
                className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-700 disabled:opacity-50 shrink-0 self-end"
                aria-label="Publier le commentaire"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

{/* Liste des commentaires */}
          {loadingComments ? (
            <div className="flex flex-col items-center justify-center py-4 gap-2">
              <svg className="animate-spin w-6 h-6 text-blue-500" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-sm text-gray-500">Chargement des commentaires...</p>
            </div>
          ) : comments.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-2">
              Aucun commentaire pour le moment.
            </p>
          ) : (
            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {parentComments.map((comment) => renderCommentItem(comment))}
            </div>
          )}
        </div>
      )}

      {/* Modal de partage */}
      {showShareModal && (
        <ShareModal
          post={post}
          onClose={() => setShowShareModal(false)}
          onShared={handleShared}
        />
      )}

      {/* Modal de confirmation de suppression de commentaire */}
      {confirmDeleteComment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmDeleteComment(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-semibold text-gray-800 text-center">
              Voulez-vous vraiment supprimer ce commentaire ?
            </h3>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setConfirmDeleteComment(null)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 rounded-xl transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  const id = confirmDeleteComment
                  setConfirmDeleteComment(null)
                  handleDeleteComment(id)
                }}
                disabled={deletingCommentId === confirmDeleteComment}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-medium py-2 rounded-xl transition-colors"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PostCard
