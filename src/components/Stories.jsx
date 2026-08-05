import React, { useEffect, useCallback } from 'react'
import { Plus } from 'lucide-react';
import moment from 'moment';
import StoryModel from './StoryModel';
import Storyviews from './Storyviews';
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios'; 
import toast from 'react-hot-toast'; 

// Regroupe les stories plates (data.stories) par utilisateur, en secours si
// le backend ne renvoie pas déjà des storyGroups.
const groupStoriesByUser = (stories = []) => {
  const groupsMap = new Map();

  for (const story of stories) {
    const ownerId = story.user?._id?.toString() || story.user?.toString();
    if (!ownerId) continue;

    if (!groupsMap.has(ownerId)) {
      groupsMap.set(ownerId, {
        user: story.user,
        stories: [],
      });
    }

    groupsMap.get(ownerId).stories.push(story);
  }

  return Array.from(groupsMap.values());
};

const Stories = () => {
  const { getToken, userId } = useAuth()
  const [storyGroups, setStoryGroups] = React.useState([]);
  const [ShowModal, setShowModal] = React.useState(false);
  const [viewStory, setViewStory] = React.useState(null);
  
  const fetchStories = useCallback(async () => {
    try {
      console.log("[Stories] fetchStories lancé");
      const token = await getToken();
      console.log("[Stories] URL appelée: /api/story/get (token présent:", !!token, ")");
      const { status, data } = await api.get("/api/story/get", {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("[Stories] status HTTP:", status);

      if (data.success) {
        console.log("[Stories] réponse reçue avec succès");
        console.log("[Stories] nombre de stories (data.stories):", data.stories?.length ?? 0);
        console.log("[Stories] nombre de groupes (data.storyGroups):", data.storyGroups?.length ?? 0);

        // Le backend renvoie normalement storyGroups (structure WhatsApp).
        // En secours, si storyGroups est absent/indéfini, on regroupe data.stories.
        let groups = Array.isArray(data.storyGroups) ? data.storyGroups : [];
        if (groups.length === 0 && Array.isArray(data.stories) && data.stories.length > 0) {
          console.log("[Stories] storyGroups absent -> regroupement côté client");
          groups = groupStoriesByUser(data.stories);
        }

        console.log("[Stories] nombre de groupes après regroupement:", groups.length);
        setStoryGroups(groups);
      } else {
        console.warn("[Stories] API a renvoyé success=false:", data.message);
        toast.error(data.message || "Erreur lors du chargement des stories.");
      }
    } catch (error) {
      console.error("[Stories] Erreur API:", error);
      const msg = error.response?.data?.message || "Erreur lors du chargement des stories.";
      console.warn("[Stories] status HTTP:", error.response?.status, "message:", msg);
      toast.error(msg);
    }
  }, [getToken]);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  return (
    <div className='w-full max-w-2xl no-scrollbar overflow-x-auto px-4'>
      {/* Titre de la section (toujours visible) */}
      <div className='flex items-center justify-between pb-2'>
        <h2 className='text-base font-bold text-slate-800'>Stories</h2>
      </div>

      <div className='flex gap-4 pb-5 pt-1 items-start'>
        {/* Ajouter une carte statut : toujours visible, même sans stories */}
        <div 
          onClick={() => setShowModal(true)} 
          className='flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer group'
        >
          <div className='relative'>
            <div className='w-[68px] h-[68px] rounded-full bg-slate-100 p-[3px] transition-transform group-hover:scale-105'>
              <div className='w-full h-full rounded-full bg-gradient-to-br from-indigo-50 to-white flex items-center justify-center border border-slate-200'>
                <Plus className='w-7 h-7 text-indigo-500' />
              </div>
            </div>
            <div className='absolute -bottom-1 right-0 w-6 h-6 bg-indigo-500 border-2 border-white rounded-full flex items-center justify-center'>
              <Plus className='w-3.5 h-3.5 text-white' />
            </div>
          </div>
          <p className='text-xs font-medium text-slate-700 text-center max-w-[68px] truncate'>
            Votre story
          </p>
        </div>
        
        {/* Cartes des stories groupées par utilisateur */}
        {storyGroups.map((group) => {
          const user = group.user || {};
          const isMe = String(user._id) === String(userId);
          const hasUnseen = group.hasUnseen;
          // Groupe déjà vu : anneau gris, sinon anneau dégradé Tribu
          const ringClass = hasUnseen || isMe
            ? 'bg-gradient-to-tr from-pink-500 via-purple-500 to-indigo-500'
            : 'bg-slate-300';

          return (
            <div 
              onClick={() => setViewStory(group)}
              key={user._id || 'unknown'}
              className='flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer group'
            >
              <div className={`w-[68px] h-[68px] rounded-full p-[3px] transition-transform group-hover:scale-105 ${ringClass}`}>
                <div className='w-full h-full rounded-full bg-white p-[2px]'>
                  <img
                    src={user.profile_picture || user.image || '/default-avatar.png'}
                    alt={user.full_name || 'Utilisateur'}
                    className='w-full h-full rounded-full object-cover'
                  />
                </div>
              </div>
              <p className='text-xs font-medium text-slate-700 text-center max-w-[68px] truncate'>
                {user.full_name || 'Utilisateur'}
              </p>
<p className='text-[10px] text-slate-400 -mt-1.5'>
                {group.stories?.length || 0} {group.stories?.length > 1 ? 'stories' : 'story'}
              </p>
            </div>
          );
        })}

        {/* État vide : aucune story d'autre utilisateur, mais le cadre reste visible */}
        {storyGroups.length === 0 && (
          <p className='text-xs text-slate-400 self-center pl-2'>
            Aucune story d'un autre utilisateur pour le moment.
          </p>
        )}
      </div>
      
      {/* Modales */}
      {ShowModal && <StoryModel setShowModal={setShowModal} fetchStories={fetchStories} />}
      {viewStory && (
        <Storyviews 
          group={viewStory} 
          storyGroups={storyGroups} 
          setViewStory={setViewStory} 
          onDelete={fetchStories} 
        />
      )}
    </div>
  )
}

export default Stories
