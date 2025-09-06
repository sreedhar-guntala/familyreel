import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth, UserProfile } from './AuthContext'
import { definitions } from '../types/supabase'
import { faker } from '@faker-js/faker'

export type Category = definitions['categories']
export type MediaItem = definitions['media']

export type CommentWithAuthor = {
  id: string;
  created_at: string;
  author_id: string;
  text: string;
  author: string;
  avatar: string;
}

interface MediaContextType {
  media: MediaItem[]
  categories: Category[]
  loading: boolean
  uploadMedia: (mediaData: Omit<MediaItem, 'id' | 'created_at' | 'likes' | 'comments' | 'liked_by' | 'owner_id'>, file: File) => Promise<{error: any}>
  deleteMedia: (mediaId: string) => Promise<void>
  getCategoryById: (categoryId: string) => Category | undefined
  getMediaByCategoryId: (categoryId: string) => MediaItem[]
  searchMedia: (query: string) => MediaItem[]
  addCategory: (category: Omit<Category, 'id'>) => Promise<{ success: boolean; message?: string }>
  updateCategory: (category: Category) => Promise<{ success: boolean; message?: string }>
  deleteCategory: (categoryId: string) => Promise<{ success: boolean; message?: string }>
  toggleLike: (mediaId: string, userId: string) => Promise<void>
  addComment: (mediaId: string, commentText: string, user: UserProfile) => Promise<CommentWithAuthor | undefined>
  deleteComment: (mediaId: string, commentId: string) => Promise<void>
  isDuplicate: (fingerprint: string, categoryId: string) => Promise<boolean>
}

const MediaContext = createContext<MediaContextType | undefined>(undefined)

export const useMedia = () => {
  const context = useContext(MediaContext)
  if (context === undefined) {
    throw new Error('useMedia must be used within a MediaProvider')
  }
  return context
}

export const MediaProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth()
  const [media, setMedia] = useState<MediaItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    if (!user) return;
    setLoading(true)
    const fetchCategories = supabase.from<Category>('categories').select('*').eq('owner_id', user.id)
    const fetchMedia = supabase.from<MediaItem>('media').select('*').eq('owner_id', user.id)
    
    const [categoriesRes, mediaRes] = await Promise.all([fetchCategories, fetchMedia])
    
    if (categoriesRes.error) console.error('Error fetching categories:', categoriesRes.error)
    else setCategories(categoriesRes.data || [])
    
    if (mediaRes.error) console.error('Error fetching media:', mediaRes.error)
    else setMedia(mediaRes.data || [])

    setLoading(false)
  }

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchData()
    } else {
      setMedia([])
      setCategories([])
      setLoading(false)
    }
  }, [isAuthenticated, user])

  const uploadMedia = async (mediaData: Omit<MediaItem, 'id' | 'created_at' | 'likes' | 'comments' | 'liked_by' | 'owner_id'>, file: File) => {
    if (!user) return { error: 'User not authenticated' };

    const fileExt = file.name.split('.').pop();
    const filePath = `${user.id}/${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('media-bucket')
      .upload(filePath, file);

    if (uploadError) return { error: uploadError };

    const { data: urlData } = supabase.storage.from('media-bucket').getPublicUrl(filePath);
    if (!urlData.publicUrl) return { error: 'Could not get public URL' };

    const newMediaData: Omit<MediaItem, 'id' | 'created_at'> = {
      ...mediaData,
      url: urlData.publicUrl,
      thumbnail: urlData.publicUrl,
      owner_id: user.id,
      likes: 0,
      liked_by: [],
      comments: [],
    };

    const { data: newMedia, error: insertError } = await supabase
      .from<MediaItem>('media')
      .insert(newMediaData)
      .select()
      .single();

    if (insertError) return { error: insertError };
    if (newMedia) setMedia(prev => [newMedia, ...prev]);
    return { error: null };
  };

  const deleteMedia = async (mediaId: string) => {
    const itemToDelete = media.find(m => m.id === mediaId);
    if (!itemToDelete) return;
    
    const filePath = itemToDelete.url.split('/media-bucket/')[1];
    if (filePath) {
        await supabase.storage.from('media-bucket').remove([filePath]);
    }

    await supabase.from('media').delete().eq('id', mediaId);
    setMedia(prev => prev.filter(item => item.id !== mediaId));
  };

  const getCategoryById = (categoryId: string) => categories.find(c => c.id === categoryId);
  const getMediaByCategoryId = (categoryId: string) => media.filter(item => item.category_id === categoryId);
  const searchMedia = (query: string) => {
    const lq = query.toLowerCase();
    return media.filter(m => m.title.toLowerCase().includes(lq) || m.description?.toLowerCase().includes(lq));
  };

  const addCategory = async (categoryData: Omit<Category, 'id'>) => {
    if (!user) return { success: false, message: "User not authenticated" };
    const { data, error } = await supabase.from<Category>('categories').insert({...categoryData, owner_id: user.id}).select().single();
    if (error) return { success: false, message: error.message };
    if (data) setCategories(prev => [...prev, data]);
    return { success: true };
  };

  const updateCategory = async (updatedCategory: Category) => {
    const { data, error } = await supabase.from<Category>('categories').update(updatedCategory).eq('id', updatedCategory.id).select().single();
    if (error) return { success: false, message: error.message };
    if (data) setCategories(prev => prev.map(c => c.id === data.id ? data : c));
    return { success: true };
  };

  const deleteCategory = async (categoryId: string) => {
    const mediaInCategory = media.filter(item => item.category_id === categoryId);
    if (mediaInCategory.length > 0) {
        return { success: false, message: "Cannot delete category with media inside." };
    }
    const { error } = await supabase.from('categories').delete().eq('id', categoryId);
    if (error) return { success: false, message: error.message };
    setCategories(prev => prev.filter(c => c.id !== categoryId));
    return { success: true };
  };

  const toggleLike = async (mediaId: string, userId: string) => {
    const item = media.find(m => m.id === mediaId);
    if (!item) return;

    const likedBy = item.liked_by || [];
    const userIndex = likedBy.indexOf(userId);
    const newLikedBy = userIndex > -1 ? likedBy.filter(id => id !== userId) : [...likedBy, userId];
    
    const { data, error } = await supabase.from<MediaItem>('media').update({ liked_by: newLikedBy, likes: newLikedBy.length }).eq('id', mediaId).select().single();
    if (error) console.error("Like error:", error);
    else if (data) setMedia(prev => prev.map(m => m.id === mediaId ? data : m));
  };

  const addComment = async (mediaId: string, commentText: string, user: UserProfile): Promise<CommentWithAuthor | undefined> => {
    const item = media.find(m => m.id === mediaId);
    if (!item) return undefined;

    const newComment: CommentWithAuthor = {
      id: faker.string.uuid(),
      author_id: user.id,
      text: commentText,
      created_at: new Date().toISOString(),
      author: user.full_name,
      avatar: user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`
    };

    const currentComments = (item.comments || []) as CommentWithAuthor[];
    const newComments = [newComment, ...currentComments];

    const { data, error } = await supabase.from<MediaItem>('media').update({ comments: newComments as any }).eq('id', mediaId).select().single();
    if (error) {
      console.error("Comment error:", error);
      return undefined;
    }
    else if (data) {
      setMedia(prev => prev.map(m => m.id === mediaId ? data : m));
      return newComment;
    }
    return undefined;
  };

  const deleteComment = async (mediaId: string, commentId: string) => {
    const item = media.find(m => m.id === mediaId);
    if (!item || !item.comments) return;
    const currentComments = (item.comments || []) as CommentWithAuthor[];
    const newComments = currentComments.filter((c) => c.id !== commentId);
    const { data, error } = await supabase.from<MediaItem>('media').update({ comments: newComments as any }).eq('id', mediaId).select().single();
    if (error) console.error("Comment delete error:", error);
    else if (data) setMedia(prev => prev.map(m => m.id === mediaId ? data : m));
  };

  const isDuplicate = async (fingerprint: string, categoryId: string) => {
    const { data, error } = await supabase.from('media').select('id').eq('fingerprint', fingerprint).eq('category_id', categoryId).limit(1);
    if (error) { console.error(error); return false; }
    return data.length > 0;
  };

  return (
    <MediaContext.Provider value={{ media, categories, loading, uploadMedia, deleteMedia, getCategoryById, getMediaByCategoryId, searchMedia, addCategory, updateCategory, deleteCategory, toggleLike, addComment, deleteComment, isDuplicate }}>
      {children}
    </MediaContext.Provider>
  )
}
