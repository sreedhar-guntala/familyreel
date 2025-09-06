import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FolderOpen, Calendar, Heart, Plane, PartyPopper, Home as HomeIcon, Grid3X3, Edit, Trash2, Plus, Camera, Video, Gift, ChevronRight } from 'lucide-react'
import { useMedia, Category } from '../context/MediaContext'
import { useAuth } from '../context/AuthContext'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import CategoryModal from '../components/CategoryModal'
import ConfirmationModal from '../components/ConfirmationModal'
import { useNotifications } from '../context/NotificationsContext'

const iconComponents: { [key: string]: React.ElementType } = {
  FolderOpen, Calendar, Heart, Plane, PartyPopper, HomeIcon, Camera, Video, Gift
};

const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const Categories: React.FC = () => {
  const { user } = useAuth()
  const { categories, getMediaByCategoryId, deleteCategory, toggleLike, getCategoryById } = useMedia()
  const { addNotification } = useNotifications();
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  
  const [currentCategoryId, setCurrentCategoryId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null)

  useEffect(() => {
    const categoryIdFromUrl = searchParams.get('id');
    setCurrentCategoryId(categoryIdFromUrl);
  }, [searchParams]);

  const { subCategories, currentMedia, breadcrumbs } = useMemo(() => {
    const subs = categories.filter(c => c.parentId === currentCategoryId);
    const media = currentCategoryId ? getMediaByCategoryId(currentCategoryId) : [];
    
    const crumbs: Category[] = [];
    let parentId = currentCategoryId;
    while(parentId) {
        const parent = categories.find(c => c.id === parentId);
        if(parent) {
            crumbs.unshift(parent);
            parentId = parent.parentId;
        } else {
            parentId = null;
        }
    }
    return { subCategories: subs, currentMedia: media, breadcrumbs: crumbs };
  }, [currentCategoryId, categories, getMediaByCategoryId]);

  const handleOpenModal = (category: Category | null) => {
    setCategoryToEdit(category)
    setIsModalOpen(true)
  }

  const handleDeleteRequest = (e: React.MouseEvent, category: Category) => {
    e.stopPropagation()
    setCategoryToDelete(category);
    setIsConfirmOpen(true);
  }
  
  const confirmDeleteCategory = () => {
    if (categoryToDelete) {
      const result = deleteCategory(categoryToDelete.id)
      if (!result.success && result.message) {
        addNotification(result.message, '/categories');
      }
    }
  }

  const handleLike = (e: React.MouseEvent, mediaId: string) => {
    e.stopPropagation();
    if (user) toggleLike(mediaId, user.id);
  };

  const handleSelectCategory = (categoryId: string) => {
    setSearchParams({ id: categoryId });
  };

  const topLevelCategories = categories.filter(c => c.parentId === null);

  const renderCategoryCard = (category: Category) => {
    const Icon = iconComponents[category.icon] || FolderOpen;
    const mediaCount = getMediaByCategoryId(category.id).length;
    const subCategoryCount = categories.filter(c => c.parentId === category.id).length;
    
    const cardStyle = {
      background: `linear-gradient(to bottom right, ${hexToRgba(category.color, 0.35)}, ${hexToRgba(category.color, 0.2)})`,
      borderColor: hexToRgba(category.color, 0.4),
      color: category.color,
    };

    return (
      <motion.div
        key={category.id}
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        whileHover={{ scale: 1.02, y: -5 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => handleSelectCategory(category.id)}
        style={cardStyle}
        className="relative cursor-pointer border rounded-2xl p-6 hover:shadow-lg transition-all duration-300 group"
      >
        {user?.role === 'admin' && (
          <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-white">
            <button onClick={(e) => { e.stopPropagation(); handleOpenModal(category); }} className="p-2 bg-black/30 rounded-full hover:bg-black/50"><Edit className="w-4 h-4" /></button>
            <button onClick={(e) => handleDeleteRequest(e, category)} className="p-2 bg-black/30 rounded-full hover:bg-black/50"><Trash2 className="w-4 h-4" /></button>
          </div>
        )}
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center"><Icon className="w-6 h-6" /></div>
          <div className="text-right">
            <span className="text-sm font-medium bg-white/20 px-2 py-1 rounded-full text-white block">{mediaCount} items</span>
            {subCategoryCount > 0 && <span className="text-xs font-medium text-white/70 mt-1 block">{subCategoryCount} sub-folders</span>}
          </div>
        </div>
        <h3 className="text-xl font-bold text-white mb-2">{category.name}</h3>
        <p className="text-sm opacity-80">Explore your {category.name.toLowerCase()} collection</p>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Categories 📁</h1>
          <p className="text-cinema-300 text-lg">Organize your memories by special moments</p>
        </div>
        {user?.role === 'admin' && (
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleOpenModal(null)} className="flex items-center space-x-2 bg-accent-500 hover:bg-accent-600 text-white px-4 py-2 rounded-xl transition-colors">
            <Plus className="w-5 h-5" />
            <span className="hidden md:inline">New Category</span>
          </motion.button>
        )}
      </motion.div>

      <div className="flex items-center space-x-2 text-cinema-300 mb-8">
        <Link to="/categories" className="hover:text-white">Home</Link>
        {breadcrumbs.map(crumb => (
          <React.Fragment key={crumb.id}>
            <ChevronRight className="w-4 h-4" />
            <Link to={`/categories?id=${crumb.id}`} className="hover:text-white">{crumb.name}</Link>
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence>
        <div className="space-y-8">
          {(currentCategoryId ? subCategories : topLevelCategories).length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">{currentCategoryId ? 'Sub-Categories' : 'Top-Level Categories'}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(currentCategoryId ? subCategories : topLevelCategories).map(renderCategoryCard)}
              </div>
            </div>
          )}

          {currentMedia.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-white my-6">Media in this Category</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {currentMedia.map((item, index) => {
                  const isLiked = user && item.likedBy?.includes(user.id);
                  return (
                    <motion.div key={item.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, delay: index * 0.05 }} whileHover={{ scale: 1.02, y: -5 }} className="group cursor-pointer bg-cinema-800/30 rounded-2xl overflow-hidden border border-cinema-700/50 hover:border-accent-500/50 transition-all duration-300">
                      <div className="relative aspect-video bg-cinema-700" onClick={() => navigate(`/media/${item.id}`)}>
                        <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-lg px-2 py-1"><span className="text-xs text-white capitalize">{item.type}</span></div>
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-white mb-2 line-clamp-2 group-hover:text-accent-300 transition-colors cursor-pointer" onClick={() => navigate(`/media/${item.id}`)}>{item.title}</h3>
                        <div className="flex items-center justify-between">
                          <p className="text-cinema-400 text-sm">{new Date(item.uploadedAt).toLocaleDateString()}</p>
                          <div className="flex items-center space-x-2">
                            <motion.button whileTap={{ scale: 0.9 }} onClick={(e) => handleLike(e, item.id)} className="text-cinema-400 hover:text-red-400 transition-colors"><Heart className={`w-4 h-4 transition-colors ${isLiked ? 'fill-red-500 text-red-500' : ''}`} /></motion.button>
                            <span className="text-cinema-300 text-sm">{item.likes}</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </AnimatePresence>

      {subCategories.length === 0 && currentMedia.length === 0 && currentCategoryId && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
          <div className="w-24 h-24 bg-cinema-800/50 rounded-full flex items-center justify-center mx-auto mb-4"><Grid3X3 className="w-12 h-12 text-cinema-500" /></div>
          <h3 className="text-xl font-semibold text-white mb-2">This category is empty</h3>
          <p className="text-cinema-400">Upload some memories or create a sub-category!</p>
        </motion.div>
      )}

      <CategoryModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} categoryToEdit={categoryToEdit} parentId={currentCategoryId} />
      <ConfirmationModal isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} onConfirm={confirmDeleteCategory} title="Delete Category" message={`Are you sure you want to delete the "${categoryToDelete?.name}" category? This action cannot be undone.`} />
    </div>
  )
}

export default Categories
