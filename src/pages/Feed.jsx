import React, { useState, useEffect } from "react";
import { assets } from "../assets/assets";
import Loading from "../components/Loading";
import Stories from "../components/Stories";
import PostCard from "../components/PostCard";
import RecentMessages from "../components/RecentMessages";
import { useAuth } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import NotificationsBell from "../components/NotificationsBell.jsx";

const Feed = () => {
  const { getToken } = useAuth();
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Récupération du flux de posts
  const fetchFeeds = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const { data } = await api.get("/api/post/feed", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setFeeds(data.posts || []);
      } else {
        toast.error(data.message || "Erreur lors du chargement du fil d’actualité");
      }
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message ||
          "Impossible de charger le fil d’actualité"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeeds();
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="h-full overflow-y-scroll no-scrollbar py-5 flex items-start justify-center xl:gap-8">
      {/* Conteneur principal */}
      <div className="flex flex-col items-center w-full max-w-4xl">
        {/* Stories */}
        <Stories />

        {/* Liste des publications */}
        <div className="p-4 space-y-6 w-full">
          {feeds.length > 0 ? (
            feeds.map((post) => <PostCard key={post._id || post.id} post={post} />)
          ) : (
            <p className="text-center text-slate-500 py-6">
              Aucun post disponible pour le moment.
            </p>
          )}
        </div>
      </div>

{/* Barre latérale droite */}
      <div className="max-xl:hidden sticky top-0 space-y-4">
        {/* Notification (cloche existante rendue fonctionnelle) */}
        <NotificationsBell />

        {/* Bloc sponsor */}
        <div className="max-w-xs bg-white text-xs p-4 rounded-md inline-flex flex-col gap-2 shadow">
          <h1 className="text-slate-800 font-semibold">Sponsor</h1>
          <img
            src={assets.sponsored_img}
            alt="Image sponsorisée"
            className="w-70 h-50 rounded-md"
          />
          <p className="mt-2">Découvrez nos offres exclusives !</p>
        </div>

        {/* Messages récents */}
        <RecentMessages />
      </div>
    </div>
  );
};

export default Feed;