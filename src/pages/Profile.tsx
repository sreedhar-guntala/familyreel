import React, { useState, useRef, ChangeEvent } from 'react'
import { motion } from 'framer-motion'
import { User, Settings, Camera, Mail, Calendar, Shield, Users, Upload, Play, Image, Edit, Save, X, Trash2, UserPlus } from 'lucide-react'
import { useAuth, UserProfile } from '../context/AuthContext'
import { useMedia } from '../context/MediaContext'
import MemberModal from '../components/MemberModal'
import { useNavigate } from 'react-router-dom'
import ConfirmationModal from '../components/ConfirmationModal'
import { processImageToBlob } from '../utils/imageProcessor'

const Profile: React.FC = () => {
  const { user, members, addMember, updateMember, deleteMember, updateUserAvatar } = useAuth()
  const { media, getCategoryById } = useMedia()
  const navigate = useNavigate()
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({ name: user?.full_name || '', email: user?.email || '' })
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [memberToEdit, setMemberToEdit] = useState<UserProfile | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [memberToDelete, setMemberToDelete] = useState<UserProfile | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const userMedia = media.filter(item => item.owner_id === user?.id)
  const userVideos = userMedia.filter(item => item.type === 'video')
  const userPhotos = userMedia.filter(item => item.type === 'photo')

  const handleSave = () => { setIsEditing(false) }
  const handleCancel = () => { setEditForm({ name: user?.full_name || '', email: user?.email || '' }); setIsEditing(false) }
  const openAddModal = () => { setMemberToEdit(null); setIsModalOpen(true) }
  const openEditModal = (member: UserProfile) => { setMemberToEdit(member); setIsModalOpen(true) }

  const handleDeleteRequest = (member: UserProfile) => {
    if (user?.id === member.id) { alert("You cannot delete your own profile."); return; }
    setMemberToDelete(member);
    setIsConfirmOpen(true);
  }

  const confirmDeleteMember = () => { if (memberToDelete) deleteMember(memberToDelete.id) }

  const handleSaveMember = (memberData: Omit<UserProfile, 'avatar_url'>) => {
    if (memberData.id) { updateMember(memberData as UserProfile) } 
    else { addMember(memberData) }
    setIsModalOpen(false)
  }

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const avatarBlob = await processImageToBlob(file, 256, 256, 0.9);
        await updateUserAvatar(avatarBlob);
      } catch (error: any) {
        console.error("Failed to process avatar image:", error);
        alert(`Sorry, there was an error uploading your new avatar: ${error.message}`);
      }
    }
  };

  const stats = [
    { label: 'Total Uploads', value: userMedia.length, icon: Upload, color: 'from-accent-500/20 to-accent-600/10 border-accent-500/30 text-accent-300' },
    { label: 'Videos', value: userVideos.length, icon: Play, color: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-300' },
    { label: 'Photos', value: userPhotos.length, icon: Image, color: 'from-green-500/20 to-green-600/10 border-green-500/30 text-green-300' },
    { label: 'Family Members', value: members.length, icon: Users, color: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-300' }
  ]

  const recentUploads = userMedia.slice(0, 6)

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Profile 👤</h1>
        <p className="text-cinema-300 text-lg">Manage your account and view your contributions</p>
      </motion.div>
      <div className="max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="bg-cinema-800/30 backdrop-blur-sm border border-cinema-700/50 rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
            <div className="relative"><input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" /><img src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} alt={user?.full_name || ''} className="w-24 h-24 rounded-2xl bg-cinema-700 object-cover" /><button onClick={() => fileInputRef.current?.click()} className="absolute -bottom-2 -right-2 w-8 h-8 bg-accent-500 hover:bg-accent-600 rounded-full flex items-center justify-center transition-colors cursor-pointer"><Camera className="w-4 h-4 text-white" /></button></div>
            <div className="flex-1 text-center md:text-left">
              {isEditing ? (<div className="space-y-4"><input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="text-2xl font-bold bg-cinema-900/50 border border-cinema-700/50 rounded-xl px-4 py-2 text-white w-full md:w-auto" /><input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="bg-cinema-900/50 border border-cinema-700/50 rounded-xl px-4 py-2 text-cinema-300 w-full md:w-auto block" /></div>) : (<div><h2 className="text-2xl md:text-3xl font-bold text-white mb-2">{user?.full_name}</h2><div className="flex flex-col md:flex-row items-center md:items-start space-y-2 md:space-y-0 md:space-x-4 text-cinema-300"><div className="flex items-center space-x-2"><Mail className="w-4 h-4" /><span>{user?.email}</span></div><div className="flex items-center space-x-2"><Shield className="w-4 h-4" /><span className="capitalize">{user?.role}</span></div><div className="flex items-center space-x-2"><Calendar className="w-4 h-4" /><span>Member since Dec 2024</span></div></div></div>)}
            </div>
            <div className="flex space-x-2">
              {isEditing ? (<><motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleSave} className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl transition-colors"><Save className="w-4 h-4" /><span>Save</span></motion.button><motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleCancel} className="flex items-center space-x-2 bg-cinema-700 hover:bg-cinema-600 text-white px-4 py-2 rounded-xl transition-colors"><X className="w-4 h-4" /><span>Cancel</span></motion.button></>) : (<motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsEditing(true)} className="flex items-center space-x-2 bg-accent-500 hover:bg-accent-600 text-white px-4 py-2 rounded-xl transition-colors"><Edit className="w-4 h-4" /><span>Edit</span></motion.button>)}
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => (<motion.div key={stat.label} whileHover={{ scale: 1.02, y: -5 }} className={`bg-gradient-to-br ${stat.color} border rounded-2xl p-6`}><div className="flex items-center justify-between"><div><p className="text-sm font-medium mb-1">{stat.label}</p><p className="text-3xl font-bold text-white">{stat.value}</p></div><div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center"><stat.icon className="w-6 h-6" /></div></div></motion.div>))}
        </motion.div>
        {user?.role === 'admin' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
            <div className="flex items-center justify-between mb-6"><h3 className="text-2xl font-bold text-white">Family Members</h3><motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={openAddModal} className="flex items-center space-x-2 bg-accent-500 hover:bg-accent-600 text-white px-4 py-2 rounded-xl transition-colors"><UserPlus className="w-4 h-4" /><span>Invite Member</span></motion.button></div>
            <div className="bg-cinema-800/30 backdrop-blur-sm border border-cinema-700/50 rounded-2xl overflow-hidden"><div className="divide-y divide-cinema-700/50">{members.map(member => (<div key={member.id} className="p-4 flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0"><div className="flex items-center space-x-4"><img src={member.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.email}`} alt={member.full_name || ''} className="w-12 h-12 rounded-full bg-cinema-700 object-cover"/><div><p className="font-semibold text-white">{member.full_name}</p><p className="text-sm text-cinema-400">{member.email}</p></div></div><div className="flex items-center space-x-4"><span className={`text-xs font-medium px-3 py-1 rounded-full capitalize ${member.role === 'admin' ? 'bg-red-500/20 text-red-300' : member.role === 'member' ? 'bg-blue-500/20 text-blue-300' : 'bg-gray-500/20 text-gray-300'}`}>{member.role}</span><motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => openEditModal(member)} className="text-cinema-400 hover:text-accent-400"><Edit className="w-5 h-5" /></motion.button><motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => handleDeleteRequest(member)} className="text-cinema-400 hover:text-red-400" disabled={user?.id === member.id}><Trash2 className="w-5 h-5" /></motion.button></div></div>))}</div></div>
          </motion.div>
        )}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <div className="flex items-center justify-between mb-6"><h3 className="text-2xl font-bold text-white">Your Recent Uploads</h3><button className="text-accent-400 hover:text-accent-300 transition-colors">View All</button></div>
          {recentUploads.length > 0 ? (<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{recentUploads.map((item) => (<motion.div key={item.id} whileHover={{ scale: 1.02, y: -5 }} className="group cursor-pointer bg-cinema-800/30 rounded-2xl overflow-hidden border border-cinema-700/50 hover:border-accent-500/50 transition-all duration-300"><div className="relative aspect-video bg-cinema-700"><img src={item.thumbnail || ''} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /><div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-lg px-2 py-1"><span className="text-xs text-white capitalize">{item.type}</span></div></div><div className="p-4"><h4 className="font-semibold text-white mb-2 line-clamp-2 group-hover:text-accent-300 transition-colors">{item.title}</h4><div className="flex items-center justify-between text-cinema-400 text-sm"><span>{getCategoryById(item.category_id)?.name || 'Uncategorized'}</span><span>{new Date(item.created_at).toLocaleDateString()}</span></div></div></motion.div>))}</div>) : (<div className="text-center py-12 bg-cinema-800/30 rounded-2xl border border-cinema-700/50"><div className="w-16 h-16 bg-cinema-700/50 rounded-full flex items-center justify-center mx-auto mb-4"><Upload className="w-8 h-8 text-cinema-500" /></div><h3 className="text-xl font-semibold text-white mb-2">No uploads yet</h3><p className="text-cinema-400 mb-4">Start sharing your memories with the family!</p><button onClick={() => navigate('/upload')} className="bg-accent-500 hover:bg-accent-600 text-white px-6 py-2 rounded-xl transition-colors">Upload Your First Memory</button></div>)}
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="bg-cinema-800/30 backdrop-blur-sm border border-cinema-700/50 rounded-2xl p-6">
          <div className="flex items-center space-x-3 mb-4"><Settings className="w-6 h-6 text-accent-400" /><h3 className="text-xl font-bold text-white">Quick Settings</h3></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="flex items-center justify-between p-4 bg-cinema-900/30 rounded-xl"><span className="text-cinema-300">Email Notifications</span><div className="w-12 h-6 bg-accent-500 rounded-full relative"><div className="w-5 h-5 bg-white rounded-full absolute top-0.5 right-0.5 transition-transform"></div></div></div><div className="flex items-center justify-between p-4 bg-cinema-900/30 rounded-xl"><span className="text-cinema-300">Auto Upload</span><div className="w-12 h-6 bg-cinema-600 rounded-full relative"><div className="w-5 h-5 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform"></div></div></div></div>
        </motion.div>
      </div>
      <MemberModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleSaveMember} memberToEdit={memberToEdit} />
      <ConfirmationModal isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} onConfirm={confirmDeleteMember} title="Delete Member" message={`Are you sure you want to delete ${memberToDelete?.full_name}? This will permanently remove their profile.`} />
    </div>
  )
}

export default Profile
