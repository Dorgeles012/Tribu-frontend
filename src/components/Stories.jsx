import React, { useEffect } from 'react'
import { Plus, Trash2 } from 'lucide-react';
import moment from 'moment';
import StoryModel from './StoryModel';
import Storyviews from './Storyviews';
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios'; 
import toast from 'react-hot-toast'; 

const Stories = () => {
  const { getToken, userId } = useAuth()
  const [stories, setStories] = React.useState([]);
  const [ShowModal, setShowModal] = React.useState(false);
  const [viewStory, setViewStory] = React.useState(null);
  
  const fetchStories = async () => {
    try {
      const token = await getToken();
      const { data } = await api.get("/api/story/get", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        setStories(data.stories);
      } else {
        toast.error(data.message || "Erreur lors du chargement des stories.");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erreur lors du chargement des stories.");
    }
  }

  // Supprimer une story
  const deleteStory = async (storyId, event) => {
    event.stopPropagation();
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette story ?')) return;

    try {
      const token = await getToken();
      const { data } = await api.delete(`/api/story/delete/${storyId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        toast.success("Story supprimée avec succès");
        fetchStories(); 
      } else {
        toast.error(data.message || "Erreur lors de la suppression");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erreur lors de la suppression");
    }
  };

  useEffect(() => {
    fetchStories();
  }, []);

  return (
    <div className='w-full max-w-2xl no-scrollbar overflow-x-auto px-4'>
      <div className='flex gap-3 pb-5'>
        {/* Ajouter une carte statut */}
        <div 
          onClick={() => setShowModal(true)} 
          className='rounded-lg shadow-sm min-w-[140px] h-[190px] cursor-pointer 
          hover:shadow-lg transition-all duration-200 border-2 border-dashed border-indigo-300 bg-gradient-to-b
          from-indigo-50 to-white flex flex-col items-center justify-center p-3 flex-shrink-0'
        >
          <div className='w-12 h-12 bg-indigo-500 rounded-full flex items-center justify-center mb-3'>
            <Plus className='w-6 h-6 text-white' />      
          </div>
          <p className='text-sm font-medium text-gray-900 text-center break-words'>
            Ajouter à votre story
          </p>
        </div>
        
        {/* Cartes des stories */}
        {stories.map((story, index) => (
          <div 
            onClick={() => setViewStory(story)}
            key={story._id || index}
            className='relative rounded-lg min-w-[140px] h-[190px] cursor-pointer shadow hover:shadow-lg transition-all duration-200 bg-gradient-to-b from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 p-3 overflow-hidden'
          >
            <img
              src={story.user?.profile_picture || '/default-avatar.png'}
              alt={story.user?.full_name || 'Utilisateur'}
              className='w-10 h-10 rounded-full ring-2 ring-white shadow mb-2 z-10 relative'
            />
            
            <p className='text-white absolute bottom-2 right-2 z-10 text-xs'>
              {moment(story.createdAt).fromNow()}
            </p>
            
            {/* Affichage des médias */}
            {story.media_type !== 'text' && story.media_url && (
              <div className='absolute inset-0 rounded-lg bg-black overflow-hidden'>
                {story.media_type === 'image' ? (
                  <img 
                    src={story.media_url} 
                    alt="Story content" 
                    className='w-full h-full object-cover hover:scale-110 transition duration-500 opacity-80 hover:opacity-90'
                  />
                ) : story.media_type === 'video' ? (
                  <video 
                    src={story.media_url} 
                    className='w-full h-full object-cover hover:scale-110 transition duration-500 opacity-80 hover:opacity-90'
                    muted
                  />
                ) : null}
              </div>
            )}

            {/* Fond pour les stories texte */}
            {story.media_type === 'text' && (
              <div 
                className='absolute inset-0 rounded-lg'
                style={{ backgroundColor: story.background_color || '#4f46e5' }}
              />
            )}

            {/* Bouton de suppression */}
            {story.user?._id === userId && (
              <button
              onClick={(e) => deleteStory(story._id, e)}
              className='absolute top-2 right-2 z-20 p-2 rounded-full border border-red-300 text-red-500 
                         hover:text-white hover:bg-red-500 transition-all duration-200 
                         hover:rotate-12 active:scale-90 shadow-sm'
              title="Supprimer cette story"
            >
              <Trash2 size={14} className='text-current transition-transform duration-200' />
            </button>
            )}
          </div>
        ))}
      </div>
      
      {/* Modales */}
      {ShowModal && <StoryModel setShowModal={setShowModal} fetchStories={fetchStories} />}
      {viewStory && <Storyviews story={viewStory} setViewStory={setViewStory} onDelete={fetchStories} />}
    </div>
  )
}

export default Stories
