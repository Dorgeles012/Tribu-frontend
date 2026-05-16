import React from "react";
import { Image, X } from "lucide-react";
import toast from "react-hot-toast";
import { useUser, useAuth } from "@clerk/clerk-react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

const CreatePost = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { getToken } = useAuth();

  const [content, setContent] = React.useState("");
  const [images, setImages] = React.useState([]);
  const [videos, setVideos] = React.useState([]);
  const [mediaFiles, setMediaFiles] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  // Nom complet
  const getFullName = () => {
    if (!user) return "Utilisateur";

    return (
      user.fullName ||
      `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
      user.username ||
      user.primaryEmailAddress?.emailAddress?.split("@")[0] ||
      "Utilisateur"
    );
  };

  // Nom d'utilisateur
  const getUsername = () => {
    if (!user) return "username";

    return (
      user.username ||
      user.primaryEmailAddress?.emailAddress?.split("@")[0] ||
      "username"
    );
  };

  // Photo de profil
  const getProfilePicture = () => {
    if (!user) return "https://via.placeholder.com/150";
    return user.imageUrl || "https://via.placeholder.com/150";
  };

  // Ajout de médias (images et vidéos) avec validation
  const handleMediaChange = (e) => {
    const files = Array.from(e.target.files);

    // Maximum 5 fichiers au total
    if (mediaFiles.length + files.length > 5) {
      toast.error("Maximum 5 fichiers autorisés");
      return;
    }

    const validFiles = files.filter((file) => {
      // Accepter tous les types d'images et vidéos
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        toast.error(`${file.name} n'est pas un fichier média valide`);
        return false;
      }

      // Limite de taille : 50MB pour les vidéos, 10MB pour les images
      const maxSize = file.type.startsWith("video/") ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > maxSize) {
        const maxSizeMB = file.type.startsWith("video/") ? "50MB" : "10MB";
        toast.error(`${file.name} est trop volumineux (max ${maxSizeMB})`);
        return false;
      }

      return true;
    });

    // Séparer les images et vidéos
    const newImages = validFiles.filter(file => file.type.startsWith("image/"));
    const newVideos = validFiles.filter(file => file.type.startsWith("video/"));

    setImages((prev) => [...prev, ...newImages]);
    setVideos((prev) => [...prev, ...newVideos]);
    setMediaFiles((prev) => [...prev, ...validFiles]);
    e.target.value = "";
  };

  // Supprimer un média
  const removeMedia = (indexToRemove) => {
    const fileToRemove = mediaFiles[indexToRemove];
    setMediaFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
    
    if (fileToRemove.type.startsWith("image/")) {
      const imageIndex = images.findIndex(img => img === fileToRemove);
      if (imageIndex !== -1) {
        setImages((prev) => prev.filter((_, index) => index !== imageIndex));
      }
    } else if (fileToRemove.type.startsWith("video/")) {
      const videoIndex = videos.findIndex(vid => vid === fileToRemove);
      if (videoIndex !== -1) {
        setVideos((prev) => prev.filter((_, index) => index !== videoIndex));
      }
    }
  };

  // Créer une publication
  const handleCreatePost = async () => {
    if (!content.trim() && mediaFiles.length === 0) {
      throw new Error("Veuillez ajouter du contenu ou un média");
    }

    setLoading(true);

    try {
      const token = await getToken();
      
      // Déterminer le type de post automatiquement
      let postType = "text";
      if (images.length > 0 && videos.length > 0) {
        postType = content ? "mixed_media" : "mixed_media";
      } else if (images.length > 0) {
        postType = content ? "text_with_image" : "image";
      } else if (videos.length > 0) {
        postType = content ? "text_with_video" : "video";
      }

      const formData = new FormData();
      formData.append("content", content);
      formData.append("post_type", postType);
      
      // Ajouter tous les fichiers médias
      mediaFiles.forEach((file) => {
        formData.append("images", file); // Le backend gère la séparation
      });

      const { data } = await api.post("/api/post/add", formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setContent("");
        setImages([]);
        setVideos([]);
        setMediaFiles([]);
        navigate("/");
      } else {
        throw new Error(data.message || "Erreur lors de la publication");
      }
    } catch (error) {
      console.error(error);
      throw error; 
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative bg-slate-50">
      <div className="mx-auto max-w-6xl p-8">
        {/* Titre */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Créer une nouvelle publication
          </h1>
          <p className="text-slate-600">
            Partagez vos pensées avec vos amis et votre famille.
          </p>
        </div>

        {/* Conteneur principal */}
        <div className="max-w-xl bg-white p-6 rounded-xl shadow-md space-y-6">
          {/* Profil */}
          <div className="flex items-center gap-4">
            <img
              src={getProfilePicture()}
              alt={getFullName()}
              className="w-14 h-14 rounded-full shadow object-cover"
            />
            <div>
              <h2 className="font-semibold text-slate-900">{getFullName()}</h2>
              <p className="text-sm text-slate-600">@{getUsername()}</p>
            </div>
          </div>

          {/* Zone de texte */}
          <textarea
            className="w-full min-h-[120px] resize-none p-3 text-slate-900 border border-slate-200 rounded-lg 
                      focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none 
                      placeholder-slate-400 transition-colors"
            placeholder="Quoi de neuf ? Partagez vos pensées..."
            onChange={(e) => setContent(e.target.value)}
            value={content}
            maxLength={500}
          />

          <div className="text-xs text-slate-500 text-right">
            {content.length}/500 caractères
          </div>

          {/* Aperçu des médias */}
          {mediaFiles.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  Médias ({mediaFiles.length}/5)
                </span>
                <button
                  onClick={() => {
                    setImages([]);
                    setVideos([]);
                    setMediaFiles([]);
                  }}
                  className="text-xs text-red-500 hover:text-red-700 transition-colors"
                >
                  Tout supprimer
                </button>
              </div>
              <div className="flex gap-3 flex-wrap">
                {mediaFiles.map((file, index) => (
                  <div key={index} className="relative group">
                    {file.type.startsWith("image/") ? (
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Preview ${index + 1}`}
                        className="h-24 w-24 rounded-lg object-cover shadow-sm"
                      />
                    ) : (
                      <video
                        src={URL.createObjectURL(file)}
                        className="h-24 w-24 rounded-lg object-cover shadow-sm"
                        controls
                      />
                    )}
                    <button
                      onClick={() => removeMedia(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 
                                opacity-0 group-hover:opacity-100 transition-opacity shadow-md
                                hover:bg-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <div className="flex items-center gap-4">
              <label
                htmlFor="media"
                className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-800 
                          transition-colors cursor-pointer p-2 rounded-lg hover:bg-slate-100"
              >
                <Image className="w-5 h-5" />
                <span>Ajouter des médias</span>
              </label>
              <input
                type="file"
                id="media"
                accept="image/*,video/*"
                hidden
                multiple
                onChange={handleMediaChange}
              />
            </div>

            {/* Bouton de publication */}
            <button
              onClick={() =>
                toast.promise(handleCreatePost(), {
                  loading: "Publication en cours...",
                  success: "Publication créée avec succès !",
                  error: (err) =>
                    err.message || "Erreur lors de la publication.",
                })
              }
              disabled={loading || (!content.trim() && images.length === 0)}
              className="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-purple-500 
                        hover:from-blue-600 hover:to-purple-600 active:scale-95 transition-all 
                        text-white font-medium rounded-lg cursor-pointer 
                        disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                        shadow-md hover:shadow-lg"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Publication...
                </div>
              ) : (
                "Publier"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;
