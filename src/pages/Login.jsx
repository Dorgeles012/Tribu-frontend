import React from 'react'
import {assets} from '../assets/assets'
import { Star } from 'lucide-react'
import {} from '@clerk/clerk-react'
import { SignIn } from '@clerk/clerk-react'

const Login = () => {
  return (
    <div className='min-h-screen flex flex-col md:flex-row'>
      {/*image d'arrière-plan*/}
      <img src={assets.bgImage} alt="" className='absolute top-0 left-0 -z-1 w-full h-full object-cover' />
   {/*Côté gauche : Image de marque */}
   <div className='flex-1 flex flex-col items-start justify-between p-6 md:p-10 lg:pl-40'>
    <img src={assets.logo} alt="" className='h-40 object-contain' />
    <div>
      <div className='flex items-center gap-3 mb-4 max-md:mt-10'>
        <img src={assets.group_users} alt=""  className='h-8 md:h-10'/>
        <div>
          <div className='flex items-center gap-1 mb-1'>
            {Array(5).fill(0).map((_, i)=>( <Star key={i} className = 'size-4 md:size-4.5 text-transparent fill-amber-500'/>))}
          </div>
          <p> Utilisé par plus de 12 000 développeurs</p>
        </div>
      </div>
      <h1 className='text-2xl md:text-5xl md:pb-2 font-bold bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent'>Plus qu'un simple ami, une véritable connexion.</h1>
      <p className='text-xl md:text-xl text-amber-700 max-w-70 md:max-w-md'>Connectez-vous avec la communauté mondiale sur Tribu.</p>
    </div>
    <span className='md:h-25'></span>
   </div>
   {/*glisser vers la droite / se connecter*/}
   <div className='flex-1 flex items-center justify-center p-6 sm:p-10'>
     <SignIn />
   </div>
    </div>
  )
}

export default Login