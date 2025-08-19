import { useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface UserDetails {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  role?: string;
}

export function useStaffTransferDetails() {
  const [loading, setLoading] = useState(false);
  const [cache, setCache] = useState<Record<string, UserDetails>>({});

  const getTransferDetails = async (userId: string): Promise<UserDetails | null> => {
    // Vérifier le cache d'abord
    if (cache[userId]) {
      return cache[userId];
    }

    try {
      setLoading(true);
      
      // Récupérer les détails de l'utilisateur
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        return null;
      }
      
      const userData = userSnap.data();
      const details: UserDetails = {
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        email: userData.email || '',
        phoneNumber: userData.phoneNumber || '',
        role: userData.role || ''
      };
      
      // Mettre en cache
      setCache(prev => ({
        ...prev,
        [userId]: details
      }));
      
      return details;
    } catch (error) {
      console.error('Error fetching user details:', error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    getTransferDetails,
    loading,
    cache
  };
}