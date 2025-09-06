import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Mail, Lock, Film, Eye, EyeOff, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const Login: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { login, signUp } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { error: authError } = isSignUp
        ? await signUp(email, password, fullName)
        : await login(email, password)
      
      if (authError) {
        setError(authError.message)
      } else {
        navigate('/')
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-cinema-950 via-cinema-900 to-slate-900">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-accent-500 to-accent-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Film className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">FamilyReel</h1>
          <p className="text-cinema-400">Your cinematic family memories</p>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="bg-cinema-800/30 backdrop-blur-sm border border-cinema-700/50 rounded-2xl p-8"
        >
          <h2 className="text-2xl font-bold text-white text-center mb-6">{isSignUp ? 'Create Account' : 'Sign In'}</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/20 border border-red-500/30 text-red-300 px-4 py-3 rounded-xl text-sm"
              >
                {error}
              </motion.div>
            )}

            {isSignUp && (
              <div>
                <label className="block text-cinema-300 text-sm font-medium mb-2">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-cinema-400 w-5 h-5" />
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-3 bg-cinema-900/50 border border-cinema-700/50 rounded-xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-cinema-300 text-sm font-medium mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-cinema-400 w-5 h-5" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Enter your email"
                  className="w-full pl-10 pr-4 py-3 bg-cinema-900/50 border border-cinema-700/50 rounded-xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200" />
              </div>
            </div>

            <div>
              <label className="block text-cinema-300 text-sm font-medium mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-cinema-400 w-5 h-5" />
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter your password"
                  className="w-full pl-10 pr-12 py-3 bg-cinema-900/50 border border-cinema-700/50 rounded-xl text-white placeholder-cinema-400 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500/50 transition-all duration-200" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-cinema-400 hover:text-white transition-colors"><EyeOff className="w-5 h-5" /></button>
              </div>
            </div>

            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-accent-500 to-accent-600 text-white font-semibold py-3 px-4 rounded-xl hover:from-accent-600 hover:to-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? <div className="flex items-center justify-center space-x-2"><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div><span>Processing...</span></div> : (isSignUp ? 'Sign Up' : 'Sign In')}
            </motion.button>
          </form>

          <div className="mt-6 pt-6 border-t border-cinema-700/50">
            <p className="text-cinema-400 text-sm text-center">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}
              <button onClick={() => setIsSignUp(!isSignUp)} className="font-semibold text-accent-400 hover:text-accent-300 ml-2">
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </button>
            </p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default Login
