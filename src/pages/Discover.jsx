import React from "react";
import { Search } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "react-hot-toast";
import UserCard from "../components/UserCard.jsx";
import Loading from "../components/Loading.jsx";
import api from "../api/axios.js";
import { subscribeToAppSync } from "../services/appSync.js";

const normalizeUsers = (users) =>
  users.map((user) => ({
    ...user,
    followersCount: user.followersCount ?? user.followers?.length ?? 0,
  }));

const Discover = () => {
  const { getToken } = useAuth();
  const [input, setInput] = React.useState("");
  const [users, setUsers] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;

    if (input.trim().length < 2) {
      setUsers([]);
      setHasSearched(false);
      setLoading(false);
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        const token = await getToken();
        const searchInput = input.startsWith("@") ? input.slice(1) : input;

        const { data } = await api.post(
          "/api/user/discover",
          { input: searchInput },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (!isMounted) {
          return;
        }

        if (!data.success) {
          throw new Error(data.message || "Erreur lors de la recherche");
        }

        setUsers(normalizeUsers(data.users || []));
        setHasSearched(true);
      } catch (error) {
        if (isMounted) {
          toast.error(error.response?.data?.message || error.message || "Erreur lors de la recherche");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [getToken, input]);

  const handleFollowChange = React.useCallback((targetUserId, isFollowing, followersCount) => {
    setUsers((previousUsers) =>
      previousUsers.map((user) =>
        user._id === targetUserId
          ? {
              ...user,
              followersCount:
                typeof followersCount === "number"
                  ? followersCount
                  : Math.max(0, (user.followersCount ?? 0) + (isFollowing ? 1 : -1)),
            }
          : user
      )
    );
  }, []);

  React.useEffect(() => {
    return subscribeToAppSync((event) => {
      if (event.domain !== "social") {
        return;
      }

      if (event.targetUserId && typeof event.isFollowing === "boolean") {
        handleFollowChange(event.targetUserId, event.isFollowing, event.followersCount);
      }
    });
  }, [handleFollowChange]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Découvrez les personnes</h1>
          <p className="mt-2 text-slate-600">
            Recherchez par nom ou par @username, puis suivez sans rechargement de page.
          </p>
        </div>

        <div className="mb-8 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher par nom complet ou @username"
              className="w-full rounded-2xl border border-slate-200 py-3 pl-12 pr-4 text-sm outline-none transition focus:border-slate-900"
              onChange={(event) => setInput(event.target.value)}
              value={input}
            />
          </div>
        </div>

        {loading ? (
          <Loading height="40vh" />
        ) : hasSearched && users.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-lg font-semibold text-slate-900">Aucun utilisateur trouvé</p>
            <p className="mt-2 text-sm text-slate-500">
              Essayez un autre nom ou un autre @username.
            </p>
          </div>
        ) : (
          <>
            {hasSearched && (
              <p className="mb-5 text-sm font-medium text-slate-500">
                {users.length} résultat{users.length > 1 ? "s" : ""}
              </p>
            )}

            <motion.div
              className="flex flex-wrap gap-4"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.06 } },
              }}
            >
              {users.map((user) => (
                <motion.div
                  key={user._id}
                  variants={{
                    hidden: { opacity: 0, y: 12 },
                    visible: { opacity: 1, y: 0 },
                  }}
                >
                  <UserCard user={user} onFollowChange={handleFollowChange} />
                </motion.div>
              ))}
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
};

export default Discover;
