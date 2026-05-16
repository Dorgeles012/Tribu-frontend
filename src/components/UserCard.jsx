import React from "react";
import { MapPin, MessageCircle, UserPlus, UserMinus, Plus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import api from "../api/axios";
import { applyFollowState } from "../features/user/userSlice.js";
import { openChat } from "../features/navigation/navigationSlice.js";

const UserCard = ({ user, onFollowChange }) => {
  const currentUser = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [loadingFollow, setLoadingFollow] = React.useState(false);
  const [loadingConnect, setLoadingConnect] = React.useState(false);
  const [isFollowing, setIsFollowing] = React.useState(
    Boolean(currentUser?.following?.includes(user?._id))
  );
  const [followersCount, setFollowersCount] = React.useState(
    user?.followersCount ?? user?.followers?.length ?? 0
  );

  const isConnected = currentUser?.connections?.includes(user?._id);

  React.useEffect(() => {
    setIsFollowing(Boolean(currentUser?.following?.includes(user?._id)));
    setFollowersCount(user?.followersCount ?? user?.followers?.length ?? 0);
  }, [currentUser?.following, user?._id, user?.followersCount, user?.followers?.length]);

  const handleFollowToggle = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (loadingFollow) {
      return;
    }

    const targetId = user?._id || user?.id;
    if (!targetId) {
      toast.error("ID utilisateur introuvable");
      return;
    }

    const nextIsFollowing = !isFollowing;
    const previousFollowersCount = followersCount;
    const nextFollowersCount = Math.max(
      0,
      previousFollowersCount + (nextIsFollowing ? 1 : -1)
    );

    try {
      setLoadingFollow(true);
      setIsFollowing(nextIsFollowing);
      setFollowersCount(nextFollowersCount);
      dispatch(applyFollowState({ targetUserId: targetId, isFollowing: nextIsFollowing }));
      onFollowChange?.(targetId, nextIsFollowing, nextFollowersCount);

      const token = await getToken();
      const endpoint = nextIsFollowing ? "/api/user/follow" : "/api/user/unfollow";

      const { data } = await api.post(
        endpoint,
        { id: targetId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!data.success) {
        throw new Error(data.message || "Erreur lors du suivi");
      }

      const resolvedCount =
        data.followersCount ?? Math.max(0, previousFollowersCount + (nextIsFollowing ? 1 : -1));

      setFollowersCount(resolvedCount);
      onFollowChange?.(targetId, nextIsFollowing, resolvedCount);
      toast.success(nextIsFollowing ? "Utilisateur suivi" : "Utilisateur retiré");
    } catch (error) {
      setIsFollowing(!nextIsFollowing);
      setFollowersCount(previousFollowersCount);
      dispatch(applyFollowState({ targetUserId: targetId, isFollowing: !nextIsFollowing }));
      onFollowChange?.(targetId, !nextIsFollowing, previousFollowersCount);
      toast.error(error.response?.data?.message || error.message || "Erreur réseau");
    } finally {
      setLoadingFollow(false);
    }
  };

  const handleConnectionRequest = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const targetId = user?._id || user?.id;
    if (!targetId) {
      toast.error("ID utilisateur introuvable");
      return;
    }

    try {
      if (isConnected) {
        dispatch(openChat(targetId));
        navigate("/messages/chat");
        return;
      }

      setLoadingConnect(true);
      const token = await getToken();
      const { data } = await api.post(
        "/api/user/connect",
        { id: targetId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!data.success) {
        throw new Error(data.message || "Erreur lors de la demande");
      }

      toast.success("Demande de connexion envoyée");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Erreur réseau");
    } finally {
      setLoadingConnect(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-[320px] flex-col justify-between rounded-[28px] border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="text-center">
        <img
          src={user?.profile_picture || user?.image || "/default-avatar.png"}
          alt={user?.full_name || "Utilisateur"}
          className="mx-auto h-20 w-20 rounded-full object-cover shadow"
        />
        <p className="mt-4 text-lg font-semibold text-slate-900">
          {user?.full_name || "Utilisateur"}
        </p>
        {user?.username && <p className="text-sm text-slate-500">@{user.username}</p>}
        {user?.bio && <p className="mt-3 text-sm text-slate-600">{user.bio}</p>}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 text-sm text-slate-600">
        {user?.location ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5">
            <MapPin className="h-4 w-4" />
            <span>{user.location}</span>
          </div>
        ) : (
          <span />
        )}

        <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5">
          <span className="font-semibold text-slate-900">{followersCount}</span>
          <span>abonnés</span>
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={handleFollowToggle}
          disabled={loadingFollow}
          className={`flex-1 rounded-2xl px-4 py-3 text-sm font-medium transition ${
            isFollowing
              ? "bg-slate-200 text-slate-800 hover:bg-slate-300"
              : "bg-slate-900 text-white hover:bg-slate-700"
          } disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <span className="flex items-center justify-center gap-2">
            {isFollowing ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {isFollowing ? "Ne plus suivre" : "Suivre"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleConnectionRequest}
          disabled={loadingConnect}
          className="inline-flex w-14 items-center justify-center rounded-2xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label={isConnected ? "Ouvrir la conversation" : "Envoyer une demande"}
        >
          {isConnected ? (
            <MessageCircle className="h-5 w-5" />
          ) : (
            <Plus className="h-5 w-5" />
          )}
        </button>
      </div>
    </motion.div>
  );
};

export default UserCard;
