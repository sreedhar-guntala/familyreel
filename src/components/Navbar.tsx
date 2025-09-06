import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, FolderOpen, Upload, User, LogOut, Film } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'

const Navbar: React.FC = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/categories', icon: FolderOpen, label: 'Categories' },
    { to: '/upload', icon: Upload, label: 'Upload' },
    { to: '/profile', icon: User, label: 'Profile' },
  ]

  const getRoleLabel = (role: string | undefined) => {
    if (!role) return '';
    if (role === 'member') return 'Team Member';
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  return (
    <motion.nav
      initial={{ x: -280 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed left-0 top-0 h-full w-64 bg-cinema-900/95 backdrop-blur-sm border-r border-cinema-700/50 z-40 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-cinema-700/50">
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="flex items-center space-x-3"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-accent-500 to-accent-600 rounded-xl flex items-center justify-center">
            <Film className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">FamilyReel</h1>
            <p className="text-xs text-cinema-400">Cinematic Memories</p>
          </div>
        </motion.div>
        <NotificationBell />
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-4 py-6 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'bg-accent-500/20 text-accent-400 border border-accent-500/30'
                  : 'text-cinema-300 hover:bg-cinema-800/50 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-3 w-full"
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-accent-400' : ''}`} />
                <span className="font-medium">{item.label}</span>
              </motion.div>
            )}
          </NavLink>
        ))}
      </div>

      {/* User Profile & Logout */}
      <div className="p-4 border-t border-cinema-700/50">
        <div className="flex items-center space-x-3 p-3 rounded-xl bg-cinema-800/30 mb-3">
          <img
            src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
            alt={user?.full_name}
            className="w-10 h-10 rounded-full bg-cinema-700"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.full_name}</p>
            <p className="text-xs text-cinema-400 capitalize">{getRoleLabel(user?.role)}</p>
          </div>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="flex items-center space-x-3 w-full px-4 py-3 text-cinema-300 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </motion.button>
      </div>
    </motion.nav>
  )
}

export default Navbar
