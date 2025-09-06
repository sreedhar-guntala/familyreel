import React from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, FolderOpen, Upload, User, Bell } from 'lucide-react'
import NotificationBell from './NotificationBell'

const MobileNavbar: React.FC = () => {
  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/categories', icon: FolderOpen, label: 'Categories' },
    { to: '/upload', icon: Upload, label: 'Upload' },
    { to: '/profile', icon: User, label: 'Profile' },
  ]

  return (
    <motion.nav
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed bottom-0 left-0 right-0 bg-cinema-900/95 backdrop-blur-sm border-t border-cinema-700/50 z-40"
    >
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center space-y-1 py-2 px-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'text-accent-400'
                  : 'text-cinema-400 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <motion.div
                whileTap={{ scale: 0.9 }}
                className="flex flex-col items-center space-y-1"
              >
                <item.icon className={`w-6 h-6 ${isActive ? 'text-accent-400' : ''}`} />
                <span className="text-xs font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="mobile-nav-indicator"
                    className="w-1 h-1 bg-accent-400 rounded-full"
                  />
                )}
              </motion.div>
            )}
          </NavLink>
        ))}
         <div className="flex flex-col items-center space-y-1 py-2 px-3 rounded-xl text-cinema-400">
            <NotificationBell isMobile={true} />
            <span className="text-xs font-medium">Alerts</span>
        </div>
      </div>
    </motion.nav>
  )
}

export default MobileNavbar
