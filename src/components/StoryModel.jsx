import React from 'react'
import { ArrowLeft, TextIcon, Upload, Sparkle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@clerk/clerk-react';
import api from '../api/axios'; // Import manquant

const StoryModel = ({ setShowModal, fetchStories }) => {

    const bgColors = ["#4f46e5", "#7c3aed", "#db2777", "#e11d48", "#ca8a04", "#ad9488", "#A0522D", "#2F4F4F", "#8d884aff", "#DA70D6", "#483D8B"];

    const [mode, setMode] = React.useState('text');
    const [background, setBackground] = React.useState(bgColors[0]);
    const [text, setText] = React.useState(""); 
    const [media, setMedia] = React.useState(null);
    const [previewUrl, setPreviewUrl] = React.useState(null);
    const { getToken } = useAuth()

    const handleMediaUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            // Accepter tous les types d'images et vidéos
            if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
                toast.error('Veuillez sélectionner une image ou une vidéo valide');
                return;
            }
            
            // Limite de taille à 10MB
            if (file.size > 10 * 1024 * 1024) {
                toast.error('Le fichier ne doit pas dépasser 10MB');
                return;
            }
            
            setMedia(file);
            setPreviewUrl(URL.createObjectURL(file));
            setMode("media"); // active automatiquement le mode média
        }
    }

    const handleCreateStory = async () => {
        try {
            const media_type = media?.type?.startsWith('image') ? 'image' : media?.type?.startsWith('video') ? 'video' : 'text';
            
            if(media_type === "text" && !text){
                throw new Error("Veuillez écrire du texte pour votre story.");
            }

            console.log("Création de story:", { media_type, hasMedia: !!media, text });

            let formData = new FormData();
            formData.append("content", text);
            formData.append("media_type", media_type);
            
            if (media) {
                formData.append("media", media);
                console.log("Fichier ajouté:", media.name, media.type, media.size);
            }
            
            formData.append("background_color", background);

            const token = await getToken();
            console.log("Token obtenu:", !!token);
            
            const { data } = await api.post("/api/story/create", formData, {
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                },
            });

            console.log("Réponse du serveur:", data);

            if (data.success) {
                setShowModal(false);
                toast.success("Story créée avec succès");
                if (fetchStories) fetchStories();
            } else {
                toast.error(data.message || "Erreur lors de la création de la story.");
            }
        } catch (error) {
            console.error("Erreur complète:", error);
            console.error("Réponse d'erreur:", error.response?.data);
            toast.error(error.response?.data?.message || error.message || "Erreur lors de la création de la story.");
        }
    }

    // Nettoyer les URLs créées pour éviter les fuites mémoire
    React.useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    return (
        <div className="fixed inset-0 z-[110] min-h-screen bg-black/80 backdrop-blur text-white flex items-center justify-center p-4">
            <div className="w-full max-w-md">

                {/* Header */}
                <div className="text-center mb-4 flex items-center justify-between">
                    <button onClick={() => setShowModal(false)} className="text-white p-2 cursor-pointer">
                        <ArrowLeft />
                    </button>
                    <h2 className="text-lg font-semibold">Créer une histoire</h2>
                    <span className="w-10"></span>
                </div>

                {/* Zone de création */}
                <div className="rounded-lg h-96 flex items-center justify-center relative overflow-hidden"
                     style={{ backgroundColor: mode === 'text' ? background : 'black' }}>
                    
                    {/* Mode texte */}
                    {mode === 'text' && (
                        <textarea 
                            className="bg-transparent text-white w-full h-full p-6 text-lg resize-none focus:outline-none text-center"
                            placeholder="Écrivez votre histoire..."
                            onChange={(e) => setText(e.target.value)}
                            value={text}
                            maxLength={500}
                        />
                    )}

                    {/* Mode média : image */}
                    {mode === 'media' && previewUrl && media?.type.startsWith('image') && (
                        <img src={previewUrl} alt="" className="w-full h-full object-cover" />
                    )}

                    {/* Mode média : vidéo */}
                    {mode === 'media' && previewUrl && media?.type.startsWith('video') && (
                        <video src={previewUrl} className="w-full h-full object-cover" controls autoPlay muted />
                    )}
                </div>

                {/* Choix des couleurs (uniquement en mode texte) */}
                {mode === 'text' && (
                    <div className="flex mt-4 gap-2 flex-wrap justify-center">
                        {bgColors.map((color) => (
                            <button 
                                key={color} 
                                className={`w-8 h-8 rounded-full cursor-pointer transition-transform hover:scale-110 ${
                                    background === color ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''
                                }`}
                                style={{ backgroundColor: color }}
                                onClick={() => setBackground(color)} 
                            />
                        ))}
                    </div>
                )}

                {/* Boutons text / media */}
                <div className="flex gap-2 mt-4">
                    <button 
                        onClick={() => { 
                            setMode('text'); 
                            setMedia(null); 
                            if (previewUrl) {
                                URL.revokeObjectURL(previewUrl);
                                setPreviewUrl(null);
                            }
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-colors ${
                            mode === 'text' ? 'bg-white text-black' : 'bg-zinc-800 text-white hover:bg-zinc-700'
                        }`}
                    >
                        <TextIcon size={20}/> Texte
                    </button>

                    <label className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg cursor-pointer transition-colors ${
                        mode === 'media' ? 'bg-white text-black' : 'bg-zinc-800 text-white hover:bg-zinc-700'
                    }`}>
                        <input 
                            onChange={handleMediaUpload}
                            type="file"  
                            accept="image/*, video/*"  
                            className="hidden"
                        />
                        <Upload size={20}/> Photo / Vidéo
                    </label>
                </div>

                {/* Bouton créer l'histoire */}
                <button 
                    onClick={() => toast.promise(handleCreateStory(), {
                        loading: 'Création de la story...',
                        success: 'Story créée !',
                        error: (err) => err.message || 'Erreur lors de la création de la story.'
                    })}
                    disabled={mode === 'text' && !text.trim()}
                    className={`flex items-center justify-center gap-2 text-white py-3 mt-4 w-full rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 transition-all cursor-pointer
                    hover:bg-gradient-to-l hover:from-purple-500 hover:to-blue-500 active:scale-95 ${
                        mode === 'text' && !text.trim() ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                >
                    <Sparkle size={20} /> Créer la story
                </button>
            </div>
        </div>
    )
}

export default StoryModel