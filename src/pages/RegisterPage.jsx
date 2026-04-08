import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Globe2, Mail, Lock, User, Eye, EyeOff, ArrowRight, CheckCircle2, XCircle } from 'lucide-react'
import { authAPI, getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'

function PasswordRule({ met, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
      {met
        ? <CheckCircle2 size={13} color="var(--success)" />
        : <XCircle size={13} color="rgba(255,255,255,0.2)" />
      }
      <span style={{ color: met ? 'var(--success)' : 'rgba(255,255,255,0.35)' }}>{text}</span>
    </div>
  )
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const passwordRules = {
    length: form.password.length >= 8,
    uppercase: /[A-Z]/.test(form.password),
    digit: /[0-9]/.test(form.password),
  }
  const passwordValid = Object.values(passwordRules).every(Boolean)

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!passwordValid) {
      toast.error('Please meet all password requirements')
      return
    }
    setLoading(true)
    try {
      const response = await authAPI.register(form)
      login(response.data)
      toast.success('Account created! Welcome email sent.')
      navigate('/dashboard')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--navy)',
      overflow: 'hidden',
      position: 'relative',
    }}>
      <div style={{
        position: 'absolute',
        top: '-20%', right: '-10%',
        width: 600, height: 600,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,107,53,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Left Branding */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 60,
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }} className="auth-left">
        <div style={{ textAlign: 'center', maxWidth: 380 }}>
          <div style={{
            width: 72, height: 72,
            borderRadius: 20,
            background: 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 28px',
            boxShadow: '0 16px 40px rgba(255,107,53,0.4)',
          }}>
            <Globe2 size={36} color="white" />
          </div>
          <h1 style={{
            fontSize: 38, fontWeight: 800, color: 'white',
            lineHeight: 1.1, marginBottom: 16, letterSpacing: '-1px',
          }}>
            Join<br /><span style={{ color: 'var(--saffron)' }}>BhashAI</span>
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16, lineHeight: 1.7, marginBottom: 32 }}>
            Get started with AI-powered translation across all 22 official Indian languages. Free to use.
          </p>
          <div style={{
            padding: 20,
            borderRadius: 12,
            background: 'rgba(255,107,53,0.06)',
            border: '1px solid rgba(255,107,53,0.15)',
            textAlign: 'left',
          }}>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, lineHeight: 1.8, margin: 0 }}>
              ✉️ A welcome email will be sent to your inbox after registration.<br />
              🔒 Your password is securely hashed with bcrypt.<br />
              🚀 Powered by IndicTrans2 — state-of-the-art for Indian NLP.
            </p>
          </div>
        </div>
      </div>

      {/* Right Form */}
      <div style={{
        width: 480,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
      }} className="auth-right">
        <div style={{ width: '100%', maxWidth: 400, animation: 'fadeIn 0.4s ease' }}>
          <h2 style={{ color: 'white', fontSize: 26, fontWeight: 700, marginBottom: 8 }}>
            Create account
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14, marginBottom: 28 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--saffron)', textDecoration: 'none', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Username */}
            <div>
              <label style={labelStyle}>Username</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={iconStyle} />
                <input
                  type="text"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="johndoe"
                  required
                  minLength={3}
                  style={inputStyle}
                  onFocus={(e) => e.target.style.borderColor = 'var(--saffron)'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
              <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: 11, marginTop: 4 }}>
                Letters, numbers, and underscores only
              </p>
            </div>

            {/* Email */}
            <div>
              <label style={labelStyle}>Email address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={iconStyle} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  style={inputStyle}
                  onFocus={(e) => e.target.style.borderColor = 'var(--saffron)'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={iconStyle} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  required
                  style={{ ...inputStyle, paddingRight: 44 }}
                  onFocus={(e) => e.target.style.borderColor = 'var(--saffron)'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'rgba(255,255,255,0.3)', display: 'flex',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password rules */}
              {form.password && (
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <PasswordRule met={passwordRules.length} text="At least 8 characters" />
                  <PasswordRule met={passwordRules.uppercase} text="One uppercase letter" />
                  <PasswordRule met={passwordRules.digit} text="One number" />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !passwordValid}
              style={{
                ...submitBtnStyle,
                opacity: (!passwordValid && form.password) ? 0.5 : 1,
                cursor: !passwordValid && form.password ? 'not-allowed' : 'pointer',
              }}
              onMouseEnter={(e) => {
                if (!loading && passwordValid) e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 16, height: 16,
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'white', borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }} />
                  Creating account...
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  Create Account <ArrowRight size={16} />
                </span>
              )}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .auth-left { display: none !important; }
          .auth-right { width: 100% !important; }
        }
      `}</style>
    </div>
  )
}

const labelStyle = {
  display: 'block',
  color: 'rgba(255,255,255,0.6)',
  fontSize: 13,
  fontWeight: 500,
  marginBottom: 8,
}

const iconStyle = {
  position: 'absolute',
  left: 14, top: '50%',
  transform: 'translateY(-50%)',
  color: 'rgba(255,255,255,0.3)',
}

const inputStyle = {
  width: '100%',
  padding: '12px 14px 12px 40px',
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 10,
  color: 'white',
  fontSize: 14,
  fontFamily: 'var(--font-sans)',
  outline: 'none',
  transition: 'border-color 0.2s ease',
}

const submitBtnStyle = {
  width: '100%',
  padding: '14px',
  background: 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
  border: 'none',
  borderRadius: 10,
  color: 'white',
  fontSize: 15,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'var(--font-sans)',
  transition: 'all 0.2s ease',
  boxShadow: '0 8px 24px rgba(255,107,53,0.35)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginTop: 8,
}
