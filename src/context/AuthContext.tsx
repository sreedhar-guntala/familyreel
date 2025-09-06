import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { supabase } from '../lib/supabaseClient'
import { AuthChangeEvent, Session, User as SupabaseUser } from '@supabase/supabase-js'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'member' | 'guest'
  avatar_url?: string
}

interface AuthContextType {
  user: UserProfile | null
  members: UserProfile[]
  login: (email: string, password: string) => Promise<{ error: any }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>
  logout: () => Promise<void>
  isAuthenticated: boolean
  loading: boolean
  addMember: (member: Omit<UserProfile, 'id' | 'avatar_url'>) => Promise<any>
  updateMember: (member: UserProfile) => Promise<any>
  deleteMember: (memberId: string) => Promise<any>
  updateUserAvatar: (avatarFile: File) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [members, setMembers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSession = async (session: Session | null) => {
      if (session?.user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        
        if (error) {
          console.error('Error fetching profile:', error)
          setUser(null)
        } else {
          setUser(profile)
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, session: Session | null) => {
        setLoading(true)
        await fetchSession(session)
      }
    )
    
    // Initial check
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetchSession(session)
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchMembers();
    }
  }, [user]);

  const fetchMembers = async () => {
    const { data, error } = await supabase.from('profiles').select('*');
    if (error) console.error('Error fetching members:', error);
    else setMembers(data || []);
  };

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        }
      }
    });
    return { error };
  };

  const logout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setMembers([])
  }

  const addMember = async (memberData: Omit<UserProfile, 'id' | 'avatar_url'>) => {
    // SECURITY: This should be an RPC call to a secure Edge Function in production
    const { data, error } = await supabase.functions.invoke('invite-user', {
        body: { 
            invite_email: memberData.email, 
            invite_full_name: memberData.full_name, 
            invite_role: memberData.role 
        }
    })
    if (!error) await fetchMembers();
    return { data, error };
  }

  const updateMember = async (updatedMemberData: UserProfile) => {
    // SECURITY: This should be an RPC call to a secure Edge Function in production
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: updatedMemberData.full_name, role: updatedMemberData.role })
      .eq('id', updatedMemberData.id)
    if (!error) await fetchMembers();
    return { data, error };
  }

  const deleteMember = async (memberId: string) => {
    // SECURITY: This should be an RPC call to a secure Edge Function in production
    const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { user_id: memberId }
    })
    if (!error) await fetchMembers();
    return { data, error };
  }
  
  const updateUserAvatar = async (avatarFile: File) => {
    if (!user) throw new Error("No user logged in");

    const filePath = `${user.id}/${Date.now()}`;
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, avatarFile);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    if (!data.publicUrl) throw new Error("Could not get public URL for avatar.");

    const { data: updatedUser, error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: data.publicUrl })
      .eq('id', user.id)
      .select()
      .single();

    if (updateError) throw updateError;
    
    setUser(updatedUser);
  };


  return (
    <AuthContext.Provider value={{ user, members, login, signUp, logout, isAuthenticated: !!user, loading, addMember, updateMember, deleteMember, updateUserAvatar }}>
      {children}
    </AuthContext.Provider>
  )
}
