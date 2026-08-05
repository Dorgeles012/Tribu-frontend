import { BadgeCheck, X, Trash2, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import StoryViewersList from './StoryViewersList';

const STORY_DURATION = 30000; 

const Storyviews = ({ group, storyGroups, setViewStory, onDelete }) => {
  const { getToken, userId } = useAuth();
  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [showViewers, setShowViewers] = useState(false);
const [viewedKeys, setViewedKeys] = useState(new Set());
const videoRef = useRef(null);
  const touchStartX = useRef(null);
  const progressRef = useRef(0);

  const [orderedGroups, setOrderedGroups] = useState([]);

  useEffect(() => {
    if (!storyGroups?.length || !group) return;

    const clickedId = group.user?._id?.toString();
    const others = storyGroups.filter((g) => g.user?._id?.toString() !== clickedId);
    setOrderedGroups([group, ...others]);
    setCurrentGroupIndex(0);
    setCurrentStoryIndex(0);
    setViewedKeys(new Set());
  }, [group, storyGroups]);

  const currentGroup = orderedGroups[currentGroupIndex];
  const currentStory = currentGroup?.stories?.[currentStoryIndex];

  // Enregistrer la vue quand on affiche une story
  useEffect(() => {
    if (!currentStory) return;
    const key = currentStory._id;
    if (viewedKeys.has(key)) return;

    setViewedKeys((prev) => new Set(prev).add(key));
    const recordView = async () => {
      try {
        const token = await getToken();
        await api.post(
          `/api/story/view/${currentStory._id}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
} catch {
        // On ignore les erreurs de vue (ne bloque pas l'expérience)
      }
    };
    recordView();
  }, [currentStory, viewedKeys, getToken]);

  const goToNextStory = useCallback(() => {
    if (!currentGroup) return;
    if (currentStoryIndex < currentGroup.stories.length - 1) {
      setCurrentStoryIndex((i) => i + 1);
      setProgress(0);
} else {
      // Passer au groupe suivant
      if (currentGroupIndex < orderedGroups.length - 1) {
        setCurrentGroupIndex((i) => i + 1);
        setCurrentStoryIndex(0);
        setProgress(0);
      } else {
        // Dernier groupe : fermer le viewer
        setViewStory(null);
      }
    }
  }, [currentGroup, currentGroupIndex, currentStoryIndex, orderedGroups, setViewStory]);

  const goToPrevStory = useCallback(() => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex((i) => i - 1);
      setProgress(0);
    } else if (currentGroupIndex > 0) {
      // Revenir au groupe précédent sur sa dernière story
      const prevGroup = orderedGroups[currentGroupIndex - 1];
      setCurrentGroupIndex((i) => i - 1);
      setCurrentStoryIndex(prevGroup?.stories?.length - 1 || 0);
      setProgress(0);
    }
  }, [currentGroupIndex, currentStoryIndex, orderedGroups]);

  // Gestion de la progression (auto-avance)
  useEffect(() => {
    if (!currentStory) return;
    setProgress(0);
    progressRef.current = 0;

    // Si c'est une vidéo, on ne chronomètre pas (la fin de la vidéo déclenche la suivante)
    if (currentStory.media_type === 'video') {
      if (videoRef.current) {
        videoRef.current.play().catch(() => {});
      }
      return;
    }

    const interval = setInterval(() => {
      progressRef.current += 2;
      setProgress(progressRef.current);
      if (progressRef.current >= 100) {
        clearInterval(interval);
        goToNextStory();
      }
    }, STORY_DURATION / 50);

    return () => clearInterval(interval);
  }, [currentStory, goToNextStory]);

  // Gérer la fin d'une vidéo
  const handleVideoEnded = () => {
    goToNextStory();
  };

  // Clic gauche / droite
  const handleContainerClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width / 2) {
      goToPrevStory();
    } else {
      goToNextStory();
    }
  };

  // Swipe mobile
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(deltaX) > 50) {
      if (deltaX < 0) {
        goToNextStory();
      } else {
        goToPrevStory();
      }
    }
    touchStartX.current = null;
  };

  // Navigation clavier
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') setViewStory(null);
      if (e.key === 'ArrowRight') goToNextStory();
      if (e.key === 'ArrowLeft') goToPrevStory();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goToNextStory, goToPrevStory, setViewStory]);

  const handleDeleteStory = async () => {
    if (!currentStory) return;
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette story ?')) return;

    try {
      const token = await getToken();
      const { data } = await api.delete(`/api/story/delete/${currentStory._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        toast.success("Story supprimée avec succès");
        setViewStory(null);
        if (onDelete) onDelete();
      } else {
        toast.error(data.message || "Erreur lors de la suppression");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erreur lors de la suppression");
    }
  };

  if (!currentGroup || !currentStory) {
    return null;
  }

const isOwnStory = String(currentGroup.user?._id) === String(userId);
  const viewsCount = currentStory.views_count?.length || 0;

  const renderContent = () => {
    switch (currentStory.media_type) {
      case 'text':
        return (
          <div 
            className='w-full h-full flex items-center justify-center p-8 text-white text-2xl text-center'
            style={{ backgroundColor: currentStory.background_color }}
          >
            {currentStory.content}
          </div>
        );

      case 'image':
        return (
          <div className='w-full h-full flex items-center justify-center bg-black'>
            <img 
              src={currentStory.media_url} 
              alt="Story content" 
              className='max-w-full max-h-full object-contain'
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        );

      case 'video':
        return (
          <div className='w-full h-full flex items-center justify-center bg-black'>
            <video 
              ref={videoRef}
              onEnded={handleVideoEnded} 
              src={currentStory.media_url} 
              className='max-w-full max-h-full object-contain' 
              autoPlay 
              playsInline
              onError={(e) => {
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
  };

  return (
    <div 
      className='fixed inset-0 h-screen bg-black z-[110] flex items-center justify-center overflow-hidden'
      onClick={handleContainerClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Barres de progression multiples */}
      <div className='absolute top-0 left-0 right-0 z-30 flex gap-1 p-2 pt-3 px-3'>
        {currentGroup.stories.map((story, idx) => (
          <div key={story._id || idx} className='flex-1 h-1 bg-white/30 rounded-full overflow-hidden'>
            <div 
              className='h-full bg-white transition-all duration-100 linear'
              style={{
                width: idx < currentStoryIndex ? '100%' : idx === currentStoryIndex ? `${progress}%` : '0%',
              }}
            />
          </div>
        ))}
      </div>

      {/* Informations utilisateur - En haut à gauche */}
      <div className='absolute top-5 left-4 flex items-center space-x-3 p-2 px-3 sm:px-4 backdrop-blur-2xl rounded-full bg-black/50 z-20'>
        <img 
          src={currentGroup.user?.profile_picture || currentGroup.user?.image || '/default-avatar.png'} 
          alt="profile" 
          className='size-8 sm:size-9 rounded-full object-cover border border-white' 
        />
        <div className='flex items-center space-x-1 text-white font-medium text-sm sm:text-base'>
          <span>{currentGroup.user?.full_name || 'Utilisateur'}</span>
          {currentGroup.user?.isVerified && <BadgeCheck size={18} className="text-blue-400" />}
        </div>
      </div>

      {/* Compteur de vues pour ses propres stories */}
      {isOwnStory && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setShowViewers(true);
          }}
          className='absolute top-5 right-16 flex items-center gap-1.5 text-white/90 bg-black/50 backdrop-blur-2xl rounded-full px-3 py-2 text-sm hover:bg-black/70 transition-colors z-20 cursor-pointer'
        >
          <Eye className='w-4 h-4' /> {viewsCount} vue{viewsCount > 1 ? 's' : ''}
        </button>
      )}

      {/* Bouton suppression - pour les stories de l'utilisateur connecté */}
      {isOwnStory && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            handleDeleteStory();
          }} 
          className='absolute top-5 left-4 mt-16 text-white bg-red-500/80 hover:bg-red-600 rounded-full p-2 focus:outline-none transition-colors z-20 cursor-pointer'
          title="Supprimer cette story"
        >
          <Trash2 size={16} className='text-current' />
        </button>
      )}

      {/* Bouton de fermeture */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          setViewStory(null);
        }} 
        className='absolute top-5 right-4 text-white text-3xl font-bold focus:outline-none z-20 cursor-pointer'
      >
        <X className='w-7 h-7 hover:scale-110 transition' />
      </button>

      {/* Indicateurs de navigation */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          goToPrevStory();
        }}
        className='absolute left-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-20 cursor-pointer p-2'
        aria-label="Story précédente"
      >
        <ChevronLeft className='w-10 h-10' />
      </button>
      <button 
        onClick={(e) => {
          e.stopPropagation();
          goToNextStory();
        }}
        className='absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-20 cursor-pointer p-2'
        aria-label="Story suivante"
      >
        <ChevronRight className='w-10 h-10' />
      </button>

      {/* Contenu de la story */}
      <div className='w-full h-full flex items-center justify-center'>
        {renderContent()}
      </div>

{/* Liste des viewers */}
      {showViewers && (
        <StoryViewersList story={currentStory} setShowViewers={setShowViewers} />
      )}
    </div>
  )
}

export default Storyviews
