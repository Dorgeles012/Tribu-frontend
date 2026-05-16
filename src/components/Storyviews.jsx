import { BadgeCheck, X, Trash2 } from 'lucide-react'
import React, { useState, useEffect } from 'react'
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const Storyviews = ({ story, setViewStory, onDelete }) => {
  const [progress, setProgress] = useState(0)
  const { getToken, userId } = useAuth()

  // Fonction pour supprimer la story
  const handleDeleteStory = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette story ?')) {
      return;
    }

    try {
      const token = await getToken();
      const { data } = await api.delete(`/api/story/delete/${story._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        toast.success("Story supprimée avec succès");
        setViewStory(null); // Fermer la vue
        if (onDelete) onDelete(); // Notifier le parent pour recharger
      } else {
        toast.error(data.message || "Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("Erreur suppression:", error);
      toast.error(error.response?.data?.message || "Erreur lors de la suppression");
    }
  };

  // Gestion automatique de la progression
  useEffect(() => {
    setProgress(0) // reset à chaque ouverture de story

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          setViewStory(null) // ferme la story quand terminé
          return 100
        }
        return prev + 1
      })
    }, 50) // durée = 100 * 50ms = 5s

    return () => clearInterval(interval)
  }, [story, setViewStory])

  const renderContent = () => {
    switch (story.media_type) {
      case 'text':
        return (
          <div 
            className='w-full h-full flex items-center justify-center p-8 text-white text-2xl text-center'
            style={{ backgroundColor: story.background_color }}
          >
            {story.content}
          </div>
        );

      case 'image':
        return (
          <div className='w-full h-full flex items-center justify-center bg-black'>
            <img 
              src={story.media_url} 
              alt="Story content" 
              className='max-w-full max-h-full object-contain'
              onError={(e) => {
                console.error('Erreur de chargement de l\'image:', story.media_url);
                e.target.style.display = 'none';
              }}
            />
          </div>
        );

      case 'video':
        return (
          <div className='w-full h-full flex items-center justify-center bg-black'>
            <video 
              onEnded={() => setViewStory(null)} 
              src={story.media_url} 
              className='max-w-full max-h-full object-contain' 
              controls 
              autoPlay 
              onError={(e) => {
                console.error('Erreur de chargement de la vidéo:', story.media_url);
                e.target.style.display = 'none';
              }}
            />
          </div>
        );

      default:
        return (
          <div className='w-full h-full flex items-center justify-center bg-black text-white text-xl'>
            Type de story non supporté
          </div>
        );
    }
  }

  return (
    <div className='fixed inset-0 h-screen bg-black z-[110] flex items-center justify-center'>

      {/* Barre de progression */}
      <div className='absolute top-0 left-0 w-full h-1 bg-white/30 z-20'>
        <div 
          className='h-full bg-white transition-all duration-100 linear' 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
         
      {/* Informations utilisateur - En haut à gauche */}
      <div className='absolute top-4 left-4 flex items-center space-x-3 p-2 px-4 sm:p-4 sm:px-8 backdrop-blur-2xl rounded bg-black/50 z-20'>
        <img 
          src={story.user?.profile_picture || '/default-avatar.png'} 
          alt="profile" 
          className='size-7 sm:size-8 rounded-full object-cover border border-white' 
        />
        <div className='flex items-center space-x-1 text-white font-medium text-sm sm:text-base'>
          <span>{story.user?.full_name || 'Utilisateur'}</span>
          {story.user?.isVerified && <BadgeCheck size={20} className="text-blue-500" />}
        </div>
      </div>

      {/* Bouton de suppression - seulement pour les stories de l'utilisateur connecté */}
      {story.user?._id === userId && (
        <button 
          onClick={handleDeleteStory} 
          className='absolute top-4 right-16 text-white bg-red-500 hover:bg-red-600 rounded-full p-2 focus:outline-none transition-colors z-20'
          title="Supprimer cette story"
        >
          <Trash2 size={14} className='text-current transition-transform duration-200' />
        </button>
      )}

      {/* Bouton de fermeture */}
      <button 
        onClick={() => setViewStory(null)} 
        className='absolute top-4 right-4 text-white text-3xl font-bold focus:outline-none z-20'
      >
        <X className='w-6 h-6 hover:scale-110 transition cursor-pointer' />
      </button>

      {/* Contenu de la story */}
      <div className='w-full h-full flex items-center justify-center'>
        {renderContent()}
      </div>

    </div>
  )
}

export default Storyviews