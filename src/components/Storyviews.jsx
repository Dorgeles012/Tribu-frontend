import { BadgeCheck, X, Trash2, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import StoryViewersList from './StoryViewersList';

// Durées fixes (en millisecondes)
const IMAGE_DURATION = 15000;      // image & texte → 15 secondes
const VIDEO_MAX_DURATION = 30000;  // vidéo → 30 secondes maximum

// Délai avant de considérer un appui comme un "maintien" (pause)
const HOLD_THRESHOLD = 250; // ms

const Storyviews = ({ group, storyGroups, setViewStory, onDelete }) => {
  const { getToken, userId } = useAuth();
const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [showViewers, setShowViewers] = useState(false);
  const [viewedKeys, setViewedKeys] = useState(new Set());
  const videoRef = useRef(null);
  const touchStartX = useRef(null);
  const progressRef = useRef(0);
  const rafRef = useRef(null);
  const barRefs = useRef([]);
  const isPausedRef = useRef(false);
  const wasHeldRef = useRef(false);
  const holdTimerRef = useRef(null);
  const pointerStartRef = useRef(null);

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
  const currentStory = currentGroup?.stories?.[currentGroupIndex >= 0 ? currentStoryIndex : 0];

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

  // Durée effective en fonction du type réel de la story
  const getStoryDuration = useCallback((story) => {
    if (!story) return IMAGE_DURATION;
    if (story.media_type === 'video') {
      // Vidéo : 30s maximum. On laisse la durée réelle de la vidéo être
      // gérée par l'évènement timeupdate / onEnded (voir plus bas).
      return VIDEO_MAX_DURATION;
    }
    // Image & texte : 15 secondes fixes
    return IMAGE_DURATION;
  }, []);

  const goToNextStory = useCallback(() => {
    if (!currentGroup) return;
if (currentStoryIndex < currentGroup.stories.length - 1) {
      progressRef.current = 0;
      setCurrentStoryIndex((i) => i + 1);
    } else {
      // Passer au groupe suivant
      if (currentGroupIndex < orderedGroups.length - 1) {
        progressRef.current = 0;
        setCurrentGroupIndex((i) => i + 1);
        setCurrentStoryIndex(0);
      } else {
        // Dernier groupe : fermer le viewer
        setViewStory(null);
      }
    }
  }, [currentGroup, currentGroupIndex, currentStoryIndex, orderedGroups, setViewStory]);

  const goToPrevStory = useCallback(() => {
if (currentStoryIndex > 0) {
      progressRef.current = 0;
      setCurrentStoryIndex((i) => i - 1);
    } else if (currentGroupIndex > 0) {
      // Revenir au groupe précédent sur sa dernière story
      const prevGroup = orderedGroups[currentGroupIndex - 1];
      progressRef.current = 0;
      setCurrentGroupIndex((i) => i - 1);
      setCurrentStoryIndex(prevGroup?.stories?.length - 1 || 0);
    }
  }, [currentGroupIndex, currentStoryIndex, orderedGroups]);

  // Moteur de progression image/texte : requestAnimationFrame.
  // La barre est mise à jour directement dans le DOM (via ref), ce qui évite
  // tout re-render React à chaque frame → progressbar fluide et sans saut.
  const startImageTextProgress = useCallback((story, storyIndex) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (!story) return;

    const duration = getStoryDuration(story);
    const startProgress = progressRef.current;
    const startTime = performance.now();

    const tick = (now) => {
      if (isPausedRef.current) return;
      const elapsed = now - startTime;
      const pct = Math.min(startProgress + (elapsed / duration) * 100, 100);
      progressRef.current = pct;
      const barEl = barRefs.current[storyIndex];
      if (barEl) barEl.style.width = `${pct}%`;
      if (pct >= 100) {
        rafRef.current = null;
        goToNextStory();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [getStoryDuration, goToNextStory]);

  // Pause / Reprise de la progression
  const pauseProgress = useCallback(() => {
    if (isPausedRef.current) return;
    isPausedRef.current = true;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
const video = videoRef.current;
    if (video && currentStory?.media_type === 'video') {
      video.pause();
    }
  }, [currentStory]);

  const resumeProgress = useCallback(() => {
    if (!isPausedRef.current) return;
    isPausedRef.current = false;
    const video = videoRef.current;
    if (video && currentStory?.media_type === 'video') {
      video.play().catch(() => {});
      return;
    }
    // Reprendre l'animation image/texte exactement au même endroit
    startImageTextProgress(currentStory, currentStoryIndex);
  }, [currentStory, currentStoryIndex, startImageTextProgress]);

  // Gestion de la progression (auto-avance) - synchronisée à la durée réelle
useEffect(() => {
    if (!currentGroup || !currentStory) return;
    progressRef.current = 0;
    isPausedRef.current = false;
    wasHeldRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;

    // Réinitialiser les largeurs des barres directement côté DOM
    barRefs.current.forEach((el, idx) => {
      if (!el) return;
      el.style.width = idx < currentStoryIndex ? '100%' : idx === currentStoryIndex ? '0%' : '0%';
    });

    const video = videoRef.current;

    // Vidéo : progression synchronisée à la vidéo (max 30s)
    if (currentStory.media_type === 'video') {
      if (video) {
        video.currentTime = 0;
        video.play().catch(() => {});
      }
      return;
    }

    // Image / texte : animation fluide via requestAnimationFrame
    startImageTextProgress(currentStory, currentStoryIndex);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [currentGroup, currentStory, currentStoryIndex, startImageTextProgress]);

  // Synchroniser la progression vidéo + cap 30 secondes
  const handleVideoTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video || !currentStory) return;

    const max = VIDEO_MAX_DURATION / 1000; // 30 secondes en secondes
    const current = video.currentTime;

    // Ne pas dépasser 30 secondes
    if (current >= max) {
      goToNextStory();
      return;
    }

    const actualDuration = video.duration || max;
    const effDuration = Math.min(actualDuration, max);
    const pct = Math.min((current / effDuration) * 100, 100);
    progressRef.current = pct;
    const barEl = barRefs.current[currentStoryIndex];
    if (barEl) barEl.style.width = `${pct}%`;
  }, [currentStory, goToNextStory, currentStoryIndex]);

  // Gérer la fin d'une vidéo (durée réelle < 30s)
  const handleVideoEnded = () => {
    if (isPausedRef.current) return;
    goToNextStory();
  };

  // ---- Maintien : PAUSE (touch) ----
  const handleTouchStart = (e) => {
    const clientX = e.touches[0].clientX;
    touchStartX.current = clientX;
    pointerStartRef.current = { x: clientX, y: e.touches[0].clientY };
    wasHeldRef.current = false;

    clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      wasHeldRef.current = true;
      pauseProgress();
    }, HOLD_THRESHOLD);
  };

  const handleTouchEnd = (e) => {
    clearTimeout(holdTimerRef.current);
    const video = videoRef.current;

    // Si c'était un maintien : reprise, sans navigation
    if (wasHeldRef.current) {
      wasHeldRef.current = false;
      resumeProgress();
      touchStartX.current = null;
      pointerStartRef.current = null;
      return;
    }

    // Tap / swipe
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - (pointerStartRef.current?.y || e.changedTouches[0].clientY);

    if (Math.abs(deltaY) > Math.abs(deltaX)) {
      // Swipe vertical : on ignore (ne pas faire défiler)
    } else if (Math.abs(deltaX) > 50) {
      if (deltaX < 0) {
        goToNextStory();
      } else {
        goToPrevStory();
      }
    } else {
      // Tap court gauche / droite
      const rect = e.currentTarget?.getBoundingClientRect?.();
      const x = rect ? e.changedTouches[0].clientX - rect.left : e.changedTouches[0].clientX;
      if (typeof rect?.width === 'number' && x < rect.width / 2) {
        goToPrevStory();
      } else {
        goToNextStory();
      }
    }
    touchStartX.current = null;
    pointerStartRef.current = null;
  };

  const handleTouchMove = (e) => {
    // Détecter un déplacement horizontal important pour annuler le maintien
    if (pointerStartRef.current) {
      const dx = e.touches[0].clientX - pointerStartRef.current.x;
      const dy = e.touches[0].clientY - pointerStartRef.current.y;
      if (Math.abs(dx) > 15 || Math.abs(dy) > 15) {
        clearTimeout(holdTimerRef.current);
        wasHeldRef.current = false;
      }
    }
  };

// ---- Maintien : PAUSE (souris / desktop) ----
  const handlePointerDown = (e) => {
    // Sur les écrans tactiles, on ne gère que via les évènements touch
    if (e.pointerType === 'touch') return;
    if (e.button !== undefined && e.button !== 0) return; // seulement clic gauche
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    wasHeldRef.current = false;

    clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      wasHeldRef.current = true;
      pauseProgress();
    }, HOLD_THRESHOLD);
  };

  const handlePointerUp = (e) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(holdTimerRef.current);

    // Si c'était un maintien : reprise, sans navigation
    if (wasHeldRef.current) {
      wasHeldRef.current = false;
      resumeProgress();
      pointerStartRef.current = null;
      return;
    }

    // Tap court gauche / droite
    const rect = e.currentTarget?.getBoundingClientRect?.();
    if (!rect) return;
    const x = e.clientX - rect.left;
    if (x < rect.width / 2) {
      goToPrevStory();
    } else {
      goToNextStory();
    }
    pointerStartRef.current = null;
  };

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    if (pointerStartRef.current) {
      const dx = e.clientX - pointerStartRef.current.x;
      const dy = e.clientY - pointerStartRef.current.y;
      if (Math.abs(dx) > 15 || Math.abs(dy) > 15) {
        clearTimeout(holdTimerRef.current);
        wasHeldRef.current = false;
      }
    }
  };

  const handlePointerLeave = (e) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(holdTimerRef.current);
    if (wasHeldRef.current) {
      wasHeldRef.current = false;
      resumeProgress();
    }
    pointerStartRef.current = null;
  };

  // Empêche les interactions des boutons de déclencher la navigation du conteneur
  const stopInteraction = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  // Nettoyage global des timers à la fermeture
  useEffect(() => {
    return () => {
      clearTimeout(holdTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Bloque le scroll du body tant que le Story Viewer est ouvert :
  // aucune scrollbar (ni verticale, ni horizontale) sur tout l'écran.
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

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
              onTimeUpdate={handleVideoTimeUpdate}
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
      className='fixed inset-0 h-screen bg-black z-[110] flex items-center justify-center overflow-hidden select-none'
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Barres de progression multiples */}
      <div className='absolute top-0 left-0 right-0 z-30 flex gap-1 p-2 pt-3 px-3'>
        {currentGroup.stories.map((story, idx) => (
          <div key={story._id || idx} className='flex-1 h-1 bg-white/30 rounded-full overflow-hidden'>
            <div
              ref={(el) => { barRefs.current[idx] = el; }}
              className='h-full bg-white'
              style={{
                width: idx < currentStoryIndex ? '100%' : idx === currentStoryIndex ? `${progressRef.current}%` : '0%',
                // Barre active pilotée par requestAnimationFrame → pas de transition
                transition: idx === currentStoryIndex ? 'none' : 'width 0.2s linear',
              }}
            />
          </div>
        ))}
      </div>

      {/* Informations utilisateur - En haut à gauche */}
      <div className='absolute top-5 left-4 flex items-center space-x-3 p-2 px-3 sm:px-4 backdrop-blur-2xl rounded-full bg-black/50 z-20 pointer-events-none'>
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

{/* Compteur de vues pour ses propres stories - CENTRÉ EN BAS */}
      {isOwnStory && (
        <button
          onClick={() => setShowViewers(true)}
          onPointerDown={stopInteraction}
          onPointerUp={stopInteraction}
          onTouchStart={stopInteraction}
          onTouchEnd={stopInteraction}
          className='absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-white bg-black/50 backdrop-blur-2xl rounded-full px-4 py-2 text-sm hover:bg-black/70 transition-colors z-20 cursor-pointer'
        >
          <Eye className='w-4 h-4' /> {viewsCount} vue{viewsCount > 1 ? 's' : ''}
        </button>
      )}

      {/* Bouton suppression - EN BAS À DROITE, indépendant du compteur de vues */}
      {isOwnStory && (
        <button
          onClick={() => handleDeleteStory()}
          onPointerDown={stopInteraction}
          onPointerUp={stopInteraction}
          onTouchStart={stopInteraction}
          onTouchEnd={stopInteraction}
          className='absolute bottom-6 right-4 text-white bg-red-500/80 hover:bg-red-600 rounded-full p-3 focus:outline-none transition-colors z-20 cursor-pointer'
          title="Supprimer cette story"
        >
          <Trash2 size={18} className='text-current' />
        </button>
      )}

      {/* Bouton de fermeture */}
      <button
        onClick={() => setViewStory(null)}
        onPointerDown={stopInteraction}
        onPointerUp={stopInteraction}
        onTouchStart={stopInteraction}
        onTouchEnd={stopInteraction}
        className='absolute top-5 right-4 text-white text-3xl font-bold focus:outline-none z-20 cursor-pointer'
      >
        <X className='w-7 h-7 hover:scale-110 transition' />
      </button>

      {/* Indicateurs de navigation */}
      <button
        onClick={goToPrevStory}
        onPointerDown={stopInteraction}
        onPointerUp={stopInteraction}
        onTouchStart={stopInteraction}
        onTouchEnd={stopInteraction}
        className='absolute left-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-20 cursor-pointer p-2'
        aria-label="Story précédente"
      >
        <ChevronLeft className='w-10 h-10' />
      </button>
      <button
        onClick={goToNextStory}
        onPointerDown={stopInteraction}
        onPointerUp={stopInteraction}
        onTouchStart={stopInteraction}
        onTouchEnd={stopInteraction}
        className='absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-20 cursor-pointer p-2'
        aria-label="Story suivante"
      >
        <ChevronRight className='w-10 h-10' />
      </button>

      {/* Contenu de la story */}
      <div className='w-full h-full flex items-center justify-center pointer-events-none'>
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
