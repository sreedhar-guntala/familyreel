import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Play, Calendar, Clock, User, Heart } from 'lucide-react'
import { useMedia } from '../context/MediaContext'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const Home: React.FC = () => {
  const { media, searchMedia, toggleLike, getCategoryById } = useMedia()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearch = (query: string) => {
    setSearchQuery(query)
  }

  const filteredMedia = searchQuery.trim() ? searchMedia(searchQuery) : media;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleLike = (e: React.MouseEvent, mediaId: string) => {
    e.stopPropagation();
    if (user) {
      toggleLike(mediaId, user.id);
    }
  };

  const recentMedia = filteredMedia.slice(0, 12)

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Welcome back, {user?.name}! 🎬</h1>
        <p className="text-cinema-300 text-lg">Your family memories await in cinematic quality</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="mb-8">
        <div className="relative max-w-2xl">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-cinema-400 w-5 h-5" />
          <input type="text" placeholder="Search your family memories..." value={searchQuery} onChange={(e) => handleSearch(e.target.value)} className="w-full pl-12 pr-4 py-4 bg-cinema-800/50 border border-cinema-700/50 rounded-2xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200" />
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-accent-500/20 to-accent-600/10 border border-accent-500/30 rounded-2xl p-6"><div className="flex items-center justify-between"><div><p className="text-accent-300 text-sm font-medium">Total Media</p><p className="text-3xl font-bold text-white">{media.length}</p></div><div className="w-12 h-12 bg-accent-500/20 rounded-xl flex items-center justify-center"><Play className="w-6 h-6 text-accent-400" /></div></div></div>
        <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-blue-500/30 rounded-2xl p-6"><div className="flex items-center justify-between"><div><p className="text-blue-300 text-sm font-medium">Videos</p><p className="text-3xl font-bold text-white">{media.filter(m => m.type === 'video').length}</p></div><div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center"><Play className="w-6 h-6 text-blue-400" /></div></div></div>
        <div className="bg-gradient-to-br from-green-500/20 to-green-600/10 border border-green-500/30 rounded-2xl p-6"><div className="flex items-center justify-between"><div><p className="text-green-300 text-sm font-medium">Photos</p><p className="text-3xl font-bold text-white">{media.filter(m => m.type === 'photo').length}</p></div><div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center"><Calendar className="w-6 h-6 text-green-400" /></div></div></div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
        <div className="flex items-center justify-between mb-6"><h2 className="text-2xl font-bold text-white">{searchQuery ? `Search Results (${filteredMedia.length})` : 'Recent Memories'}</h2></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {recentMedia.map((item, index) => {
            const isLiked = user && item.likedBy?.includes(user.id);
            const category = getCategoryById(item.categoryId);
            return (
              <motion.div key={item.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, delay: index * 0.05 }} whileHover={{ scale: 1.02, y: -5 }} className="group cursor-pointer bg-cinema-800/30 rounded-2xl overflow-hidden border border-cinema-700/50 hover:border-accent-500/50 transition-all duration-300">
                <div className="relative aspect-video bg-cinema-700" onClick={() => navigate(`/media/${item.id}`)}>
                  <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-lg px-2 py-1"><div className="flex items-center space-x-1">{item.type === 'video' ? (<><Play className="w-3 h-3 text-white" /><span className="text-xs text-white">{formatDuration(item.duration || 0)}</span></>) : (<Calendar className="w-3 h-3 text-white" />)}</div></div>
                  {item.type === 'video' && (<div onClick={() => navigate(`/media/${item.id}`)} className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center"><div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center"><Play className="w-8 h-8 text-white ml-1" /></div></div>)}
                </div>
                <div className="p-4" onClick={() => navigate(`/media/${item.id}`)}>
                  <h3 className="font-semibold text-white mb-2 line-clamp-2 group-hover:text-accent-300 transition-colors">{item.title}</h3>
                  <div className="flex items-center justify-between text-cinema-400 text-sm mb-3"><div className="flex items-center space-x-1"><User className="w-3 h-3" /><span>{item.uploadedBy}</span></div><div className="flex items-center space-x-1"><Clock className="w-3 h-3" /><span>{new Date(item.uploadedAt).toLocaleDateString()}</span></div></div>
                  <div className="flex items-center justify-between">
                    <span className="inline-block bg-accent-500/20 text-accent-300 text-xs px-2 py-1 rounded-full">{category?.name || 'Uncategorized'}</span>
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
        {filteredMedia.length === 0 && searchQuery && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
            <div className="w-24 h-24 bg-cinema-800/50 rounded-full flex items-center justify-center mx-auto mb-4"><Search className="w-12 h-12 text-cinema-500" /></div>
            <h3 className="text-xl font-semibold text-white mb-2">No results found</h3>
            <p className="text-cinema-400">Try searching with different keywords</p>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}

export default Home
