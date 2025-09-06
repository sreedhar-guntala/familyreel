import React, { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Upload as UploadIcon, Camera, Video, Plus, X, CheckCircle, FileText, Tag } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { useMedia, MediaItem } from '../context/MediaContext'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '../context/NotificationsContext'
import { processImageToBlob } from '../utils/imageProcessor'

interface UploadFile {
  file: File
  preview: string
  type: 'video' | 'photo'
}

const Upload: React.FC = () => {
  const { categories, uploadMedia, isDuplicate } = useMedia()
  const { user } = useAuth()
  const { addNotification } = useNotifications()
  const navigate = useNavigate()
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    categoryId: categories.find(c => c.parent_id === null)?.id || '',
    tags: ''
  })

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      type: file.type.startsWith('video/') ? 'video' as const : 'photo' as const
    }))
    setUploadFiles(prev => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.mkv']
    },
    multiple: true
  })

  const removeFile = (index: number) => {
    setUploadFiles(prev => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0 || !formData.categoryId || !user) {
        addNotification("Please select files and a category.", "/upload");
        return;
    }

    setUploading(true);
    let uploadedCount = 0;
    
    for (const uploadFile of uploadFiles) {
      const { file, type } = uploadFile;
      const fingerprint = `${file.name}-${file.size}-${file.lastModified}`;
      
      if (await isDuplicate(fingerprint, formData.categoryId)) {
        addNotification(`Skipped duplicate file: "${file.name}"`, '/upload');
        continue;
      }

      const fileToUpload = type === 'photo' 
        ? await processImageToBlob(file, 1920, 1080, 0.85)
        : file;

      const mediaData: Omit<MediaItem, 'id' | 'created_at' | 'likes' | 'comments' | 'liked_by' | 'owner_id' | 'url' | 'thumbnail'> = {
        title: formData.title || file.name,
        description: formData.description,
        type: type,
        category_id: formData.categoryId,
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        size: fileToUpload.size,
        fingerprint,
      };

      const { error } = await uploadMedia(mediaData, fileToUpload);
      
      if (error) {
        addNotification(`Failed to upload ${file.name}: ${error.message}`, '/upload');
      } else {
        addNotification(`${user.full_name} uploaded a new ${type}: "${mediaData.title}"`, `/media/${'new_id'}`); // Link is tricky without return
        uploadedCount++;
      }
    }

    if (uploadedCount > 0) {
      setUploadSuccess(true);
      setTimeout(() => navigate('/'), 1500);
    } else if (uploadFiles.length > 0) {
      addNotification('All selected files were already present in this category.', '/upload');
    }
    
    setUploading(false);
  };

  const renderCategoryOptions = (parentId: string | null, level: number): JSX.Element[] => {
    return categories
      .filter(c => c.parent_id === parentId)
      .flatMap(category => [
        <option key={category.id} value={category.id}>
          {'--'.repeat(level)} {category.name}
        </option>,
        ...renderCategoryOptions(category.id, level + 1)
      ]);
  };

  if (uploadSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 200 }} className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle className="w-12 h-12 text-white" /></motion.div>
          <h2 className="text-3xl font-bold text-white mb-2">Upload Successful! 🎉</h2>
          <p className="text-cinema-300 mb-4">Your memories have been added to the family collection</p>
          <p className="text-cinema-400 text-sm">Redirecting to home...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Upload Memories 📸</h1>
        <p className="text-cinema-300 text-lg">Share your precious moments with the family</p>
      </motion.div>
      <div className="max-w-4xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
            <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 cursor-pointer ${isDragActive ? 'border-accent-500 bg-accent-500/10' : 'border-cinema-600 hover:border-accent-500/50 hover:bg-cinema-800/30'}`}>
              <input {...getInputProps()} />
              <div className="w-16 h-16 bg-accent-500/20 rounded-full flex items-center justify-center mx-auto mb-4"><UploadIcon className="w-8 h-8 text-accent-400" /></div>
              <h3 className="text-xl font-semibold text-white mb-2">{isDragActive ? 'Drop your files here' : 'Drag & drop your media'}</h3>
              <p className="text-cinema-400 mb-4">or click to browse your files</p>
              <div className="flex items-center justify-center space-x-6 text-sm text-cinema-500"><div className="flex items-center space-x-2"><Camera className="w-4 h-4" /><span>Photos</span></div><div className="flex items-center space-x-2"><Video className="w-4 h-4" /><span>Videos</span></div></div>
            </div>
          </motion.div>
          {uploadFiles.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Selected Files ({uploadFiles.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {uploadFiles.map((uploadFile, index) => (
                  <motion.div key={index} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.1 }} className="relative bg-cinema-800/30 rounded-xl overflow-hidden border border-cinema-700/50">
                    <div className="aspect-video bg-cinema-700 relative">{uploadFile.type === 'photo' ? <img src={uploadFile.preview} alt="Preview" className="w-full h-full object-cover" /> : <video src={uploadFile.preview} className="w-full h-full object-cover" controls={false} />}<div className="absolute top-2 left-2 bg-black/70 px-2 py-1 rounded-lg"><span className="text-white text-xs capitalize">{uploadFile.type}</span></div><button type="button" onClick={() => removeFile(index)} className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-colors"><X className="w-4 h-4 text-white" /></button></div>
                    <div className="p-3"><p className="text-white text-sm font-medium truncate">{uploadFile.file.name}</p><p className="text-cinema-400 text-xs">{(uploadFile.file.size / (1024 * 1024)).toFixed(1)} MB</p></div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
          {uploadFiles.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div><label className="block text-cinema-300 text-sm font-medium mb-2"><FileText className="w-4 h-4 inline mr-2" />Title</label><input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Give your memory a title" className="w-full px-4 py-3 bg-cinema-800/50 border border-cinema-700/50 rounded-xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200" /></div>
              <div>
                <label className="block text-cinema-300 text-sm font-medium mb-2">Category</label>
                <select value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })} className="w-full px-4 py-3 bg-cinema-800/50 border border-cinema-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200">
                  <option value="" disabled>-- Select a Category --</option>
                  {renderCategoryOptions(null, 0)}
                </select>
              </div>
              <div className="md:col-span-2"><label className="block text-cinema-300 text-sm font-medium mb-2">Description</label><textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Tell the story behind this memory..." rows={3} className="w-full px-4 py-3 bg-cinema-800/50 border border-cinema-700/50 rounded-xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200 resize-none" /></div>
              <div className="md:col-span-2"><label className="block text-cinema-300 text-sm font-medium mb-2"><Tag className="w-4 h-4 inline mr-2" />Tags (comma separated)</label><input type="text" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} placeholder="family, celebration, fun, memories" className="w-full px-4 py-3 bg-cinema-800/50 border border-cinema-700/50 rounded-xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200" /></div>
            </motion.div>
          )}
          {uploadFiles.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.3 }} className="flex justify-end">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={uploading} className="flex items-center space-x-2 bg-gradient-to-r from-accent-500 to-accent-600 text-white font-semibold px-8 py-3 rounded-xl hover:from-accent-600 hover:to-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                {uploading ? (<><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Uploading...</span></>
                ) : (<><Plus className="w-5 h-5" /><span>Upload {uploadFiles.length} file{uploadFiles.length > 1 ? 's' : ''}</span></>)}
              </motion.button>
            </motion.div>
          )}
        </form>
      </div>
    </div>
  )
}

export default Upload
