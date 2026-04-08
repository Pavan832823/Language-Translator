import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search, Zap } from 'lucide-react'
import { LANGUAGES } from '../utils/languages'

export default function LanguageSelector({
  value,
  onChange,
  excludeCode = null,
  allowAuto = false,
  label = 'Language',
  placeholder = 'Select language',
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const dropdownRef = useRef(null)

  const filteredLanguages = LANGUAGES.filter(lang => {
    if (lang.code === excludeCode) return false
    if (!search) return true
    const q = search.toLowerCase()
    return lang.name.toLowerCase().includes(q) || lang.native.includes(q)
  })

  const selectedLang = LANGUAGES.find(l => l.code === value)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (code) => {
    onChange(code)
    setOpen(false)
    setSearch('')
  }

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {label && (
        <label style={{
          display: 'block', fontSize: 12, fontWeight: 600,
          color: 'var(--text-muted)', marginBottom: 6,
          textTransform: 'uppercase', letterSpacing: '0.06em',
        }}>
          {label}
        </label>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '11px 14px',
          background: 'white',
          border: `1.5px solid ${open ? 'var(--saffron)' : 'var(--border)'}`,
          borderRadius: 10,
          cursor: 'pointer',
          fontFamily: 'var(--font-sans)',
          fontSize: 14,
          transition: 'border-color 0.2s ease',
          color: 'var(--text-primary)',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!value && allowAuto ? (
            <>
              <Zap size={15} color="var(--saffron)" />
              <span style={{ color: 'var(--saffron)', fontWeight: 600 }}>Auto-detect</span>
            </>
          ) : selectedLang ? (
            <>
              <span>{selectedLang.flag}</span>
              <span style={{ fontWeight: 500 }}>{selectedLang.name}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{selectedLang.native}</span>
            </>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>{placeholder}</span>
          )}
        </span>
        <ChevronDown
          size={16}
          color="var(--text-muted)"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.2s' }}
        />
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0, right: 0,
          background: 'white',
          border: '1.5px solid var(--border)',
          borderRadius: 12,
          boxShadow: 'var(--shadow-lg)',
          zIndex: 999,
          overflow: 'hidden',
          animation: 'fadeIn 0.15s ease',
        }}>
          {/* Search bar */}
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{
                position: 'absolute', left: 10, top: '50%',
                transform: 'translateY(-50%)', color: 'var(--text-muted)',
              }} />
              <input
                autoFocus
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search languages..."
                style={{
                  width: '100%',
                  padding: '7px 10px 7px 30px',
                  border: '1px solid var(--border)',
                  borderRadius: 7,
                  fontSize: 13,
                  fontFamily: 'var(--font-sans)',
                  outline: 'none',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {/* Auto-detect option */}
          {allowAuto && (
            <button
              onClick={() => handleSelect(null)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                background: !value ? 'rgba(255,107,53,0.06)' : 'transparent',
                border: 'none',
                borderBottom: '1px solid var(--border)',
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
                textAlign: 'left',
              }}
            >
              <Zap size={15} color="var(--saffron)" />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--saffron)' }}>Auto-detect</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Detect language automatically</div>
              </div>
            </button>
          )}

          {/* Language list */}
          <div style={{ maxHeight: 240, overflowY: 'auto' }}>
            {filteredLanguages.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                No languages found
              </div>
            ) : filteredLanguages.map(lang => (
              <button
                key={lang.code}
                onClick={() => handleSelect(lang.code)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 14px',
                  background: value === lang.code ? 'rgba(255,107,53,0.06)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  textAlign: 'left',
                  transition: 'background 0.1s ease',
                }}
                onMouseEnter={(e) => {
                  if (value !== lang.code) e.currentTarget.style.background = 'var(--off-white)'
                }}
                onMouseLeave={(e) => {
                  if (value !== lang.code) e.currentTarget.style.background = 'transparent'
                }}
              >
                <span style={{ fontSize: 18 }}>{lang.flag}</span>
                <div>
                  <div style={{
                    fontSize: 13, fontWeight: value === lang.code ? 600 : 500,
                    color: value === lang.code ? 'var(--saffron)' : 'var(--text-primary)',
                  }}>
                    {lang.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {lang.native}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
