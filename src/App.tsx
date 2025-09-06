import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { motion } from 'framer-motion'
import Layout from './components/Layout'
import Home from './pages/Home'
import Categories from './pages/Categories'
import Upload from './pages/Upload'
import Profile from './pages/Profile'
import Login from './pages/Login'
import MediaViewer from './pages/MediaViewer'
import { AuthProvider } from './context/AuthContext'
import { MediaProvider } from './context/MediaContext'
import { NotificationsProvider } from './context/NotificationsContext'

function App() {
  return (
    <Router>
      <AuthProvider>
        <MediaProvider>
          <NotificationsProvider>
            <div className="min-h-screen bg-gradient-to-br from-cinema-950 via-cinema-900 to-slate-900 text-white font-cinematic">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/" element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="categories" element={<Categories />} />
                    <Route path="upload" element={<Upload />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="media/:id" element={<MediaViewer />} />
                  </Route>
                </Routes>
              </motion.div>
            </div>
          </NotificationsProvider>
        </MediaProvider>
      </AuthProvider>
    </Router>
  )
}

export default App
