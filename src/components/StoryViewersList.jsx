import { X, Eye, BadgeCheck } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import moment from 'moment';

const StoryViewersList = ({ story, setShowViewers }) => {
  const { getToken } = useAuth();
  const [viewers, setViewers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchViewers = async () => {
      try {
        setLoading(true);
        const token = await getToken();
        const { data } = await api.get(`/api/story/views/${story._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (data.success) {
          setViewers(data.viewers || []);
        } else {
          toast.error(data.message || "Erreur lors du chargement des vues.");
        }
      } catch (error) {
        toast.error(error.response?.data?.message || "Erreur lors du chargement des vues.");
      } finally {
        setLoading(false);
      }
    };

    fetchViewers();
  }, [story._id, getToken]);

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-purple-50">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Personnes ayant vu votre story</h3>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Eye className="w-3.5 h-3.5" /> {viewers.length} vue{viewers.length > 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={() => setShowViewers(false)}
            className="p-2 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Liste des viewers */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
{loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm">Chargement des vues...</p>
            </div>
          ) : viewers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <Eye className="w-10 h-10 mb-3" />
              <p className="text-sm">Aucune vue pour le moment</p>
            </div>
) : (
            viewers.map((viewer) => (
              <div
                key={viewer._id || viewer?.userId || Math.random()}
                className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors"
              >
                <img
                  src={viewer.profile_picture || viewer.image || '/default-avatar.png'}
                  alt={viewer.full_name || viewer.username || 'Utilisateur'}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-indigo-100"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 flex items-center gap-1 truncate">
                    {viewer.full_name || viewer.username || 'Utilisateur'}
                    {viewer.isVerified && <BadgeCheck className="w-4 h-4 text-blue-500 flex-shrink-0" />}
                  </p>
                  <p className="text-xs text-slate-500">
                    {viewer.viewedAt ? moment(viewer.viewedAt).fromNow() : 'A vu votre story'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default StoryViewersList;
