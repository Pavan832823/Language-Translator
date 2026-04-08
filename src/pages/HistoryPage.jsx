import React, { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { History, Trash2, Copy, ChevronLeft, ChevronRight, Filter, Search, Languages, FileText, Image, Globe2, RotateCcw, Check } from 'lucide-react'
import { historyAPI, getErrorMessage } from '../services/api'
import { getLanguageName } from '../utils/languages'
import { formatDistanceToNow } from 'date-fns'

const TYPE_ICONS = {
  text: Languages,
  file: FileText,
  image: Image,
  multi: Globe2,
}

const TYPE_COLORS = {
  text: '#3B82F6',
  file: '#8B5CF6',
  image: '#10B981',
  multi: '#F59E0B',
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const handle = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button onClick={handle} style={actionBtnStyle} title="Copy translation">
      {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
    </button>
  )
}

function HistoryCard({ item, onDelete }) {
  const Icon = TYPE_ICONS[item.translation_type] || Languages
  const color = TYPE_COLORS[item.translation_type] || '#3B82F6'
  const [expanded, setExpanded] = useState(false)

  const timeAgo = (() => {
    try {
      return formatDistanceToNow(new Date(item.created_at), { addSuffix: true })
    } catch {
      return 'some time ago'
    }
  })()

  return (
    <div style={{
      background: 'white',
      border: '1px solid var(--border)',
      borderRadius: 12,
      overflow: 'hidden',
      transition: 'box-shadow 0.2s ease',
      animation: 'fadeIn 0.3s ease',
    }}
      onMouseEnter={(e) => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
      onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
    >
      {/* Card header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        borderBottom: '1px solid var(--off-white)',
        background: `${color}08`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28,
            borderRadius: 7,
            background: `${color}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Icon size={14} color={color} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              {getLanguageName(item.source_language)}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>→</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              {getLanguageName(item.target_language)}
            </span>
            {item.detected_language && (
              <span style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 99,
                background: 'rgba(255,107,53,0.1)', color: 'var(--saffron)',
                fontWeight: 600,
              }}>
                auto-detected
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{timeAgo}</span>
          <CopyButton text={item.translated_text} />
          <button onClick={() => onDelete(item.id)} style={{ ...actionBtnStyle, color: 'var(--error)' }} title="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding: '14px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Original
            </p>
            <p style={{
              fontSize: 13,
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: expanded ? 'unset' : 3,
              WebkitBoxOrient: 'vertical',
            }}>
              {item.input_text}
            </p>
          </div>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Translation
            </p>
            <p style={{
              fontSize: 14,
              color: 'var(--text-primary)',
              lineHeight: 1.7,
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: expanded ? 'unset' : 3,
              WebkitBoxOrient: 'vertical',
            }}>
              {item.translated_text}
            </p>
          </div>
        </div>

        {/* Expand toggle */}
        {(item.input_text.length > 150 || item.translated_text.length > 150) && (
          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              marginTop: 10,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--saffron)',
              fontSize: 12,
              fontWeight: 600,
              fontFamily: 'var(--font-sans)',
              padding: 0,
            }}
          >
            {expanded ? 'Show less ↑' : 'Show more ↓'}
          </button>
        )}
      </div>
    </div>
  )
}

export default function HistoryPage() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [typeFilter, setTypeFilter] = useState('')
  const [clearingAll, setClearingAll] = useState(false)
  const PAGE_SIZE = 15

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, page_size: PAGE_SIZE }
      if (typeFilter) params.translation_type = typeFilter
      const response = await historyAPI.getHistory(params)
      setHistory(response.data.items)
      setTotal(response.data.total)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, typeFilter])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const handleDelete = async (id) => {
    try {
      await historyAPI.deleteHistory(id)
      setHistory(prev => prev.filter(item => item.id !== id))
      setTotal(prev => prev - 1)
      toast.success('History item deleted')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all translation history? This cannot be undone.')) return
    setClearingAll(true)
    try {
      await historyAPI.clearHistory()
      setHistory([])
      setTotal(0)
      toast.success('All history cleared')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setClearingAll(false)
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Translation History
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {total} total translations
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
            style={{
              padding: '8px 12px',
              border: '1.5px solid var(--border)',
              borderRadius: 8,
              fontFamily: 'var(--font-sans)',
              fontSize: 13,
              color: 'var(--text-primary)',
              background: 'white',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="">All Types</option>
            <option value="text">Text</option>
            <option value="file">File</option>
            <option value="image">Image</option>
            <option value="multi">Multi</option>
          </select>

          {total > 0 && (
            <button
              onClick={handleClearAll}
              disabled={clearingAll}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 14px',
                border: '1.5px solid rgba(255,77,109,0.3)',
                borderRadius: 8,
                background: 'rgba(255,77,109,0.06)',
                color: 'var(--error)',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                fontFamily: 'var(--font-sans)',
              }}
            >
              <Trash2 size={14} />
              Clear All
            </button>
          )}

          <button
            onClick={fetchHistory}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 14px',
              border: '1.5px solid var(--border)',
              borderRadius: 8,
              background: 'white',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 13,
              fontFamily: 'var(--font-sans)',
            }}
          >
            <RotateCcw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div style={{
            width: 40, height: 40,
            border: '3px solid var(--border)',
            borderTopColor: 'var(--saffron)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }} />
        </div>
      ) : history.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: 80,
          background: 'white',
          border: '1px solid var(--border)',
          borderRadius: 16,
        }}>
          <History size={48} color="var(--border)" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>No translations yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {typeFilter ? 'No history for this type.' : 'Start translating to build your history.'}
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {history.map(item => (
              <HistoryCard key={item.id} item={item} onDelete={handleDelete} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginTop: 28,
            }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{ ...paginationBtnStyle, opacity: page === 1 ? 0.4 : 1 }}
              >
                <ChevronLeft size={16} />
              </button>
              <span style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{ ...paginationBtnStyle, opacity: page === totalPages ? 0.4 : 1 }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

const actionBtnStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 30,
  height: 30,
  borderRadius: 6,
  border: '1px solid var(--border)',
  background: 'var(--off-white)',
  cursor: 'pointer',
  color: 'var(--text-muted)',
  transition: 'all 0.15s ease',
}

const paginationBtnStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  borderRadius: 8,
  border: '1.5px solid var(--border)',
  background: 'white',
  cursor: 'pointer',
  color: 'var(--text-secondary)',
}
