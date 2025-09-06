import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, Play, Pause, Download, Heart, Share, Calendar, User, Trash2, Send, ChevronLeft, ChevronRight
} from 'lucide-react'
import { useMedia, MediaItem, CommentWithAuthor } from '../context/MediaContext'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationsContext'
import ConfirmationModal from '../components/ConfirmationModal'
import ShareModal from '../components/ShareModal'

const dataURLtoFile = (dataUrl: string, filename: string): File | null => {
  const arr = dataUrl.split(',');
  if (arr.length < 2) return null;
  const mimeMatch = arr[0].match(/:(.*?);/);
  if (!mimeMatch) return null;
  const mime = mimeMatch[1];
  try {
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) { u8arr[n] = bstr.charCodeAt(n); }
    return new File([u8arr], filename, { type: mime });
  } catch (e) {
    return null;
  }
};

const timeAgo = (date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return `${Math.floor(interval)}y`;
    interval = seconds / 2592000;
    if (interval > 1) return `${Math.floor(interval)}mo`;
    interval = seconds / 86400;
    if (interval > 1) return `${Math.floor(interval)}d`;
    interval = seconds / 3600;
    if (interval > 1) return `${Math.floor(interval)}h`;
    interval = seconds / 60;
    if (interval > 1) return `${Math.floor(interval)}m`;
    return `${Math.floor(seconds)}s`;
};

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0 }),
  center: { zIndex: 1, x: 0, opacity: 1 },
  exit: (direction: number) => ({ zIndex: 0, x: direction < 0 ? '100%' : '-100%', opacity: 0 }),
};

const MediaViewer: React.FC = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { media, deleteMedia, toggleLike, addComment, deleteComment, getMediaByCategoryId, getCategoryById } = useMedia()
  const { user } = useAuth()
  const { addNotification } = useNotifications()
  
  const [mediaItem, setMediaItem] = useState<MediaItem | undefined>(media.find(item => item.id === id));
  const [categoryMedia, setCategoryMedia] = useState<MediaItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [direction, setDirection] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [shareText, setShareText] = useState('')
  const [newComment, setNewComment] = useState('')
  const [commentToDelete, setCommentToDelete] = useState<CommentWithAuthor | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const prevItem = currentIndex > -1 ? categoryMedia[currentIndex - 1] : null;
  const nextItem = currentIndex > -1 && currentIndex < categoryMedia.length - 1 ? categoryMedia[currentIndex + 1] : null;

  useEffect(() => {
    const currentMediaItem = media.find(item => item.id === id);
    if (!currentMediaItem) {
      if (media.length > 0) navigate('/');
      return;
    }
    setMediaItem(currentMediaItem);

    const mediaInCategory = getMediaByCategoryId(currentMediaItem.category_id);
    const cIndex = mediaInCategory.findIndex(item => item.id === id);
    
    setCategoryMedia(mediaInCategory);
    setCurrentIndex(cIndex);

    if (nextItem?.type === 'photo' && nextItem.url) new Image().src = nextItem.url;
    if (prevItem?.type === 'photo' && prevItem.url) new Image().src = prevItem.url;

  }, [id, media, navigate, getMediaByCategoryId]);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (mediaItem?.type === 'video' && isPlaying) {
        timeout = setTimeout(() => setShowControls(false), 3000);
    } else {
        setShowControls(true);
    }
    return () => clearTimeout(timeout);
  }, [showControls, isPlaying, mediaItem]);

  const goToPrev = () => { if (prevItem) { setDirection(-1); navigate(`/media/${prevItem.id}`, { replace: true }); } };
  const goToNext = () => { if (nextItem) { setDirection(1); navigate(`/media/${nextItem.id}`, { replace: true }); } };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goToPrev();
      else if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prevItem, nextItem]);

  if (!mediaItem) return null;

  const handleMouseMove = () => setShowControls(true);
  const togglePlay = () => videoRef.current?.paused ? videoRef.current?.play() : videoRef.current?.pause();

  const handleDeleteRequest = () => {
    if (user?.role === 'admin' || user?.id === mediaItem.owner_id) setIsConfirmOpen(true);
    else alert("You don't have permission to delete this item.");
  };
  const confirmDelete = () => { deleteMedia(mediaItem.id); navigate(-1); }

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = mediaItem.url;
    link.download = `${mediaItem.title.replace(/ /g, '_')}.${mediaItem.type === 'photo' ? 'jpg' : 'mp4'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async () => {
    const shareData = { title: mediaItem.title, text: `Check out this memory: "${mediaItem.title}"` };
    let sharedNatively = false;
    if (navigator.share && mediaItem.url.startsWith('data:')) {
      const file = dataURLtoFile(mediaItem.url, `${mediaItem.title}.${mediaItem.url.split(';')[0].split('/')[1] || 'jpg'}`);
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ ...shareData, files: [file] }); sharedNatively = true; } catch (e) { /* AbortError is fine */ }
      }
    }
    if (!sharedNatively) { setShareText(shareData.text); setIsShareModalOpen(true); }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;
    const addedComment = await addComment(mediaItem.id, newComment, user);
    if(addedComment && mediaItem.owner_id !== user.id) {
        addNotification(`${user.full_name} commented on your post: "${mediaItem.title}"`, `/media/${mediaItem.id}`);
    }
    setNewComment('');
  };

  const confirmDeleteComment = () => {
    if(commentToDelete) { deleteComment(mediaItem.id, commentToDelete.id); setCommentToDelete(null); }
  }

  const isLiked = user && mediaItem.liked_by?.includes(user.id);
  const category = getCategoryById(mediaItem.category_id);
  const comments = (mediaItem.comments || []) as CommentWithAuthor[];

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row" onMouseMove={handleMouseMove}>
      <div className="relative flex-grow h-screen/2 md:h-screen flex items-center justify-center overflow-hidden">
        <AnimatePresence>
          {showControls && (
            <>
              <motion.button initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} onClick={() => navigate(-1)} className="fixed top-4 left-4 z-50 bg-black/50 backdrop-blur-sm text-white p-3 rounded-full hover:bg-black/70 transition-all"><ArrowLeft className="w-6 h-6" /></motion.button>
              {prevItem && <motion.button initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} onClick={goToPrev} className="absolute top-1/2 -translate-y-1/2 left-4 z-20 bg-black/40 backdrop-blur-sm text-white p-4 rounded-full hover:bg-black/60 transition-all"><ChevronLeft className="w-8 h-8" /></motion.button>}
              {nextItem && <motion.button initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} onClick={goToNext} className="absolute top-1/2 -translate-y-1/2 right-4 z-20 bg-black/40 backdrop-blur-sm text-white p-4 rounded-full hover:bg-black/60 transition-all"><ChevronRight className="w-8 h-8" /></motion.button>}
            </>
          )}
        </AnimatePresence>
        <div className="absolute w-full h-full">
            <AnimatePresence initial={false} custom={direction}>
                <motion.img key={mediaItem.id} src={mediaItem.url} alt={mediaItem.title} custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className="absolute w-full h-full object-contain" />
            </AnimatePresence>
        </div>
      </div>

      <div className="w-full md:w-96 bg-cinema-900 flex-shrink-0 h-screen/2 md:h-screen flex flex-col">
        <div className="p-4 flex-shrink-0">
          <h2 className="text-xl font-bold mb-2">{mediaItem.title}</h2>
          <p className="text-gray-300 text-sm mb-4 line-clamp-2">{mediaItem.description}</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1.5 text-gray-400"><User className="w-4 h-4" /><span>{user?.full_name}</span></div>
              <div className="flex items-center space-x-1.5 text-gray-400"><Calendar className="w-4 h-4" /><span>{new Date(mediaItem.created_at).toLocaleDateString()}</span></div>
            </div>
            {category && <Link to={`/categories?id=${category.id}`} className="inline-block bg-accent-500/20 text-accent-300 text-xs px-3 py-1 rounded-full hover:bg-accent-500/40 transition-colors">{category.name}</Link>}
          </div>
          <div className="flex items-center justify-start space-x-4 mt-4 border-y border-cinema-800 py-3">
            <button onClick={() => user && toggleLike(mediaItem.id, user.id)} className="flex items-center space-x-2 text-white hover:text-red-400 transition-colors"><Heart className={`w-5 h-5 transition-all ${isLiked ? 'fill-red-500 text-red-500' : ''}`} /><span>{mediaItem.likes}</span></button>
            <button onClick={handleShare} className="flex items-center space-x-2 text-white hover:text-accent-400 transition-colors"><Share className="w-5 h-5" /><span>Share</span></button>
            <button onClick={handleDownload} className="flex items-center space-x-2 text-white hover:text-accent-400 transition-colors"><Download className="w-5 h-5" /><span>Download</span></button>
            {(user?.role === 'admin' || user?.id === mediaItem.owner_id) && <button onClick={handleDeleteRequest} className="flex items-center space-x-2 text-white hover:text-red-400 transition-colors"><Trash2 className="w-5 h-5" /><span>Delete</span></button>}
          </div>
        </div>
        
        <div className="flex-grow overflow-y-auto p-4 space-y-4">
          <h3 className="text-lg font-semibold text-white">Comments ({comments.length})</h3>
          {comments.map(comment => (
            <div key={comment.id} className="flex items-start space-x-3 group">
              <img src={comment.avatar} alt={comment.author} className="w-9 h-9 rounded-full bg-cinema-700" />
              <div className="flex-1 bg-cinema-800 rounded-xl p-3">
                <div className="flex items-center justify-between"><span className="font-semibold text-sm text-white">{comment.author}</span><span className="text-xs text-cinema-400">{timeAgo(new Date(comment.created_at))}</span></div>
                <p className="text-sm text-cinema-200 mt-1">{comment.text}</p>
              </div>
              {user?.role === 'admin' && <button onClick={() => setCommentToDelete(comment)} className="opacity-0 group-hover:opacity-100 text-cinema-500 hover:text-red-400 transition-opacity"><Trash2 className="w-4 h-4" /></button>}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-cinema-800 flex-shrink-0">
          <form onSubmit={handleCommentSubmit} className="flex items-center space-x-3">
            <img src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt={user?.full_name} className="w-9 h-9 rounded-full bg-cinema-700" />
            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a comment..." className="flex-1 bg-cinema-800 border border-cinema-700 rounded-full px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-accent-500" />
            <button type="submit" className="bg-accent-500 text-white rounded-full p-2.5 hover:bg-accent-600 transition-colors disabled:opacity-50" disabled={!newComment.trim()}><Send className="w-5 h-5" /></button>
          </form>
        </div>
      </div>

      <ConfirmationModal isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} onConfirm={confirmDelete} title="Delete Memory" message="Are you sure you want to permanently delete this memory?" />
      <ConfirmationModal isOpen={!!commentToDelete} onClose={() => setCommentToDelete(null)} onConfirm={confirmDeleteComment} title="Delete Comment" message="Are you sure you want to delete this comment?" />
      <ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} shareText={shareText} />
    </div>
  )
}

export default MediaViewer
