import { useState, useEffect } from 'react';
import { Pencil, Trash2, Loader2 } from 'lucide-react';
import { motion as Motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useDispatch, useSelector } from 'react-redux';
import { updateUser } from '../features/user/userSlice';
import sampleProfile from '../assets/sample_profile.jpg';

const ProfilModal = ({ setShowEdit, onProfileUpdated }) => {
  const { user: clerkUser } = useUser();
  const { getToken } = useAuth();
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.user.value);
  const [isLoading, setIsLoading] = useState(false);

  const [editForm, setEditForm] = useState({
    username: '',
    bio: '',
    location: '',
    profile_picture: null,
    cover_photo: null,
    first_name: '',
    last_name: '',
    full_name: '',
  });
  const [removeCover, setRemoveCover] = useState(false);
  const [profilePreview, setProfilePreview] = useState('');
  const [coverPreview, setCoverPreview] = useState('');

  useEffect(() => {
    if (currentUser) {
      setEditForm({
        username: currentUser.username || '',
        bio: currentUser.bio || '',
        location: currentUser.location || '',
        profile_picture: null,
        cover_photo: null,
        first_name: currentUser.first_name || '',
        last_name: currentUser.last_name || '',
        full_name:
          currentUser.full_name ||
          `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim(),
      });
      setRemoveCover(false);
    } else if (clerkUser) {
      setEditForm({
        username: clerkUser.username || '',
        bio: clerkUser.unsafeMetadata?.bio || '',
        location: clerkUser.unsafeMetadata?.location || '',
        profile_picture: null,
        cover_photo: clerkUser.unsafeMetadata?.cover_photo || '',
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        full_name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim(),
      });
      setRemoveCover(false);
    }
  }, [currentUser, clerkUser]);

  useEffect(() => {
    setEditForm((prev) => ({
      ...prev,
      full_name: `${prev.first_name} ${prev.last_name}`.trim(),
    }));
  }, [editForm.first_name, editForm.last_name]);

  useEffect(() => {
    if (!(editForm.profile_picture instanceof File)) {
      setProfilePreview('');
      return undefined;
    }

    const previewUrl = URL.createObjectURL(editForm.profile_picture);
    setProfilePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [editForm.profile_picture]);

  useEffect(() => {
    if (!(editForm.cover_photo instanceof File)) {
      setCoverPreview('');
      return undefined;
    }

    const previewUrl = URL.createObjectURL(editForm.cover_photo);
    setCoverPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [editForm.cover_photo]);

  const getProfileImage = () =>
    profilePreview ||
    currentUser?.profilePicture ||
    currentUser?.profile_picture ||
    currentUser?.image ||
    clerkUser?.imageUrl ||
    sampleProfile;

  const getCoverImage = () => {
    if (removeCover) return '';
    return (
      coverPreview ||
      currentUser?.coverPicture ||
      currentUser?.cover_photo ||
      clerkUser?.unsafeMetadata?.cover_photo ||
      ''
    );
  };

  const handleImageChange = (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez selectionner une image valide');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("L'image ne doit pas depasser 10MB");
      return;
    }

    if (field === 'cover_photo') {
      setRemoveCover(false);
    }

    setEditForm((prev) => ({ ...prev, [field]: file }));
  };

  const handleRemoveCover = () => {
    const hasCover = Boolean(
      currentUser?.coverPicture ||
        currentUser?.cover_photo ||
        clerkUser?.unsafeMetadata?.cover_photo ||
        editForm.cover_photo instanceof File
    );

    if (!hasCover) return;

    if (window.confirm('Supprimer la photo de couverture ?')) {
      setRemoveCover(true);
      setEditForm((prev) => ({ ...prev, cover_photo: null }));
      toast.success('La photo de couverture sera supprimee a la sauvegarde.');
    }
  };

  const handleInputChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isLoading) {
      setShowEdit(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    if (!editForm.username.trim()) {
      return toast.error("Le nom d'utilisateur est requis");
    }

    if (!editForm.first_name.trim() || !editForm.last_name.trim()) {
      return toast.error('Le prenom et le nom sont requis');
    }

    setIsLoading(true);

    try {
      const userData = new FormData();
      const {
        username,
        first_name,
        last_name,
        full_name,
        bio,
        location,
        profile_picture,
        cover_photo,
      } = editForm;

      userData.append('username', username);
      userData.append('first_name', first_name);
      userData.append('last_name', last_name);
      userData.append('full_name', full_name);
      userData.append('bio', bio);
      userData.append('location', location);

      if (profile_picture) userData.append('profilePicture', profile_picture);
      if (cover_photo && !removeCover) userData.append('coverPicture', cover_photo);
      userData.append('remove_cover', String(removeCover));

      const token = await getToken();
      const updatedUser = await dispatch(updateUser({ userData, token })).unwrap();
      if (updatedUser) {
        onProfileUpdated?.(updatedUser);
        setShowEdit(false);
      }
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message ||
          error.payload?.message ||
          error.message ||
          'Erreur lors de la mise a jour du profil'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleBackdropClick}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <Motion.div
        className="relative mx-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white shadow-lg"
        initial={{ scale: 0.85, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.85, opacity: 0, y: 30 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        <div className="p-6">
          <h1 className="mb-6 text-center text-xl font-bold">Modifier le profil</h1>
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="flex flex-col items-start gap-3">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Photo de couverture
              </label>
              <input
                type="file"
                accept="image/*"
                id="cover_photo"
                className="hidden"
                onChange={(e) => handleImageChange('cover_photo', e)}
                disabled={isLoading}
              />
              <div className="group/cover relative w-full">
                <label
                  htmlFor="cover_photo"
                  className={`block cursor-pointer ${isLoading ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  {getCoverImage() ? (
                    <img
                      src={getCoverImage()}
                      className="h-48 w-full rounded-lg bg-gray-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-48 w-full items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                      Aucune couverture
                    </div>
                  )}
                  {!isLoading && (
                    <div className="absolute inset-0 hidden items-center justify-center rounded-lg bg-black/30 transition-all group-hover/cover:flex">
                      <Pencil className="h-6 w-6 text-white" />
                    </div>
                  )}
                </label>
                {!isLoading && (
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="absolute right-2 top-2 hidden items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-red-600 shadow hover:bg-white group-hover/cover:flex"
                    aria-label="Supprimer la photo de couverture"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="relative z-10 -mt-2 ml-5 flex flex-col items-start gap-3">
              <label className="block text-sm font-medium text-gray-700">
                Photo de profil
              </label>
              <input
                type="file"
                accept="image/*"
                id="profile_picture"
                className="hidden"
                onChange={(e) => handleImageChange('profile_picture', e)}
                disabled={isLoading}
              />
              <div className="group/profile relative inline-block">
                <label
                  htmlFor="profile_picture"
                  className={`cursor-pointer ${isLoading ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <img
                    src={getProfileImage()}
                    alt="Photo de profil"
                    className="h-24 w-24 rounded-full border-4 border-white bg-gray-100 object-cover shadow-md"
                  />
                  {!isLoading && (
                    <div className="absolute inset-0 hidden items-center justify-center rounded-full bg-black/40 transition-all group-hover/profile:flex">
                      <Pencil className="h-5 w-5 text-white" />
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Prenom *
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-lg border border-gray-300 p-3 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    onChange={(e) => handleInputChange('first_name', e.target.value)}
                    value={editForm.first_name}
                    required
                    disabled={isLoading}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Nom *
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-lg border border-gray-300 p-3 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    onChange={(e) => handleInputChange('last_name', e.target.value)}
                    value={editForm.last_name}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Nom d'utilisateur *
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-gray-300 p-3 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  value={editForm.username}
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Bio
                </label>
                <textarea
                  rows={3}
                  className="w-full resize-none rounded-lg border border-gray-300 p-3 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  value={editForm.bio}
                  maxLength={160}
                  disabled={isLoading}
                />
                <div className="mt-1 text-right text-xs text-gray-500">
                  {editForm.bio.length}/160
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Localisation
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-gray-300 p-3 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  value={editForm.location}
                  maxLength={30}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-4 border-t border-gray-200 pt-4">
              <button
                type="button"
                onClick={() => !isLoading && setShowEdit(false)}
                disabled={isLoading}
                className="rounded-lg bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={
                  !editForm.username.trim() ||
                  !editForm.first_name.trim() ||
                  !editForm.last_name.trim() ||
                  isLoading
                }
                className="flex min-w-[180px] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 px-5 py-2.5 text-sm font-medium text-white shadow-md hover:from-blue-600 hover:to-purple-600 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  'Enregistrer les modifications'
                )}
              </button>
            </div>
          </form>
        </div>
      </Motion.div>
    </Motion.div>
  );
};

export default ProfilModal;
