import { Calendar, MapPin, PenBox, Verified } from 'lucide-react'
import sampleProfile from '../assets/sample_profile.jpg'

const UserProfileInfo = ({ user, posts, isOwnProfile, setShowEdit }) => {
  const profilePicture = user?.profilePicture || user?.profile_picture || user?.image || sampleProfile

  return (
    <div className="relative py-4 px-6 md:px-8 bg-white ">
      <div className="flex flex-col md:flex-row items-start gap-5">
        
        {/* Avatar */}
        <div className="w-32 h-32 border-4 border-white shadow-lg absolute -top-16 rounded-full overflow-hidden">
          <img src={profilePicture} alt={user?.full_name || "User"} className="w-full h-full object-cover" />
        </div>

        {/* Infos utilisateur */}
        <div className="w-full pt-16 md:pt-0 md:pl-36">
          <div className="flex flex-col md:flex-row items-start justify-between w-full">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-800">{user?.full_name}</h1>
                <Verified className="h-4 w-4 text-blue-500" />
              </div>
              <p className="text-gray-500">
                {user?.username ? `@${user.username}` : "Ajouter un nom d'utilisateur"}
              </p>
            </div>

            {/* Bouton Modifier le profil */}
            {isOwnProfile && (
              <button onClick={() => setShowEdit(true)} className='flex items-center gap-2 border border-gray-300 hover:bg-gray-50
              px-2 py-2 rounded-lg font-medium transition-colors mt-4 md:mt-0 cursor-pointer' >
                <PenBox className='h-4 w-4' />
                Modifier
              </button>
            )}

          </div>
          <p className='text-gray-700 text-sm max-w-md mt-4'>{user?.bio || "Cet utilisateur n'a pas encore de bio."}</p>

          <div className='flex flex-wrap items-center gap-6 text-sm text-gray-600 mt-4'>
            <span className='flex items-center gap-2'>
              <MapPin className='h-4 w-4'/>
              {user?.location || "Ajouter une localisation"}
            </span>

             <span className='flex items-center gap-2'>
              <Calendar className='h-4 w-4'/>
              Membre depuis le {new Date(user?.createdAt).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })}
            </span>
          </div>

          <div className='flex items-center gap-6 text-sm text-gray-600 mt-4'>
            <div>
              <span className='sm:text-xl font-bold '>{posts.length}</span>
              <span className='ml-1 text-gray-500'>Posts</span>
            </div>

             <div>
              <span className='sm:text-xl font-bold '>{user.followers.length}</span>
              <span className='ml-1 text-gray-500'>Abonnés</span>

            </div>

             <div>
              <span className='sm:text-xl font-bold '>{user.following.length}</span>
              <span className='ml-1 text-gray-500'>Abonnements</span>
            </div>

          </div>

        </div>

      </div>
    </div>
  )
}

export default UserProfileInfo
