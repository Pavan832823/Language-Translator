import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Languages, History, LogOut, Menu, X, Globe2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  const navLinks = [
    { to: '/dashboard', label: 'Translator', icon: Languages },
    { to: '/history', label: 'History', icon: History },
  ]

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        background: 'var(--navy)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(12px)',
      }}>
        <div className="container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 64,
        }}>
          {/* Logo */}
          <Link to="/dashboard" style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            textDecoration: 'none',
          }}>
            <div style={{
              width: 36, height: 36,
              background: 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Globe2 size={20} color="white" />
            </div>
            <div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 15, lineHeight: 1.1 }}>
                BhashAI
              </div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 500, letterSpacing: '0.05em' }}>
                INDIAN TRANSLATOR
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }} className="desktop-nav">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const isActive = location.pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 16px',
                    borderRadius: 8,
                    textDecoration: 'none',
                    fontSize: 14,
                    fontWeight: 500,
                    color: isActive ? 'white' : 'rgba(255,255,255,0.55)',
                    background: isActive ? 'rgba(255,107,53,0.15)' : 'transparent',
                    transition: 'var(--transition)',
                    border: isActive ? '1px solid rgba(255,107,53,0.3)' : '1px solid transparent',
                  }}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* User Section */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '6px 12px',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}>
              <div style={{
                width: 28, height: 28,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                color: 'white',
              }}>
                {user?.username?.[0]?.toUpperCase() || 'U'}
              </div>
              <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: 500 }}>
                {user?.username}
              </span>
            </div>

            <button
              onClick={handleLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid rgba(255,77,109,0.3)',
                background: 'rgba(255,77,109,0.08)',
                color: 'rgba(255,100,130,0.9)',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'var(--transition)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,77,109,0.18)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,77,109,0.08)'
              }}
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <style>{`
          @media (max-width: 640px) {
            .desktop-nav { display: none !important; }
          }
        `}</style>
      </header>

      {/* Mobile bottom nav */}
      <nav style={{
        display: 'none',
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'var(--navy)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        zIndex: 100,
        padding: '8px 0',
      }} className="mobile-nav">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const isActive = location.pathname === to
          return (
            <Link
              key={to}
              to={to}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                padding: '8px 20px',
                textDecoration: 'none',
                color: isActive ? 'var(--saffron)' : 'rgba(255,255,255,0.4)',
                fontSize: 11,
                fontWeight: 500,
              }}
            >
              <Icon size={20} />
              {label}
            </Link>
          )
        })}
      </nav>

      <style>{`
        @media (max-width: 640px) {
          .mobile-nav { display: flex !important; justify-content: space-around; }
        }
      `}</style>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '32px 0 80px' }}>
        {children}
      </main>
    </div>
  )
}
