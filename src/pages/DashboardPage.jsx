import React, { useState, useRef, useCallback } from 'react'
import toast from 'react-hot-toast'
import {
  ArrowLeftRight, Copy, Download, Trash2, FileText, Image,
  Languages, Zap, Upload, Check, Globe2, ChevronDown, X, Plus
} from 'lucide-react'
import { translationAPI, fileAPI, getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import LanguageSelector from '../components/LanguageSelector'
import { LANGUAGES, getLanguageName } from '../utils/languages'

const TABS = [
  { id: 'text', label: 'Text', icon: Languages },
  { id: 'file', label: 'File', icon: FileText },
  { id: 'image', label: 'Image', icon: Image },
  { id: 'multi', label: 'Multi', icon: Globe2 },
]

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('Copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button onClick={handleCopy} style={iconBtnStyle} title="Copy">
      {copied ? <Check size={15} color="var(--success)" /> : <Copy size={15} />}
    </button>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('text')

  return (
    <div className="container">
      {/* Page Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
          Translator
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Translate between English and 22 Indian languages using IndicTrans2 AI
        </p>
      </div>

      {/* Tab bar */}
      <div style={{
        display: 'flex',
        gap: 4,
        background: 'white',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
        width: 'fit-content',
      }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '9px 18px',
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              fontSize: 13,
              fontWeight: 600,
              transition: 'all 0.2s ease',
              background: activeTab === id ? 'var(--saffron)' : 'transparent',
              color: activeTab === id ? 'white' : 'var(--text-muted)',
              boxShadow: activeTab === id ? 'var(--shadow-saffron)' : 'none',
            }}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'text' && <TextTranslator />}
      {activeTab === 'file' && <FileTranslator />}
      {activeTab === 'image' && <ImageTranslator />}
      {activeTab === 'multi' && <MultiTranslator />}
    </div>
  )
}

// ─── Text Translator ───────────────────────────────────────────────────────────

function TextTranslator() {
  const [sourceLang, setSourceLang] = useState(null)
  const [targetLang, setTargetLang] = useState('hin_Deva')
  const [inputText, setInputText] = useState('')
  const [outputText, setOutputText] = useState('')
  const [loading, setLoading] = useState(false)
  const [detectedLang, setDetectedLang] = useState(null)
  const [processingTime, setProcessingTime] = useState(null)

  const handleSwapLanguages = () => {
    if (!sourceLang || !outputText) return
    const newSource = targetLang
    const newTarget = sourceLang
    setSourceLang(newSource)
    setTargetLang(newTarget)
    setInputText(outputText)
    setOutputText('')
    setDetectedLang(null)
  }

  const handleTranslate = async () => {
    if (!inputText.trim()) {
      toast.error('Please enter text to translate')
      return
    }
    if (!targetLang) {
      toast.error('Please select a target language')
      return
    }
    setLoading(true)
    setOutputText('')
    setDetectedLang(null)
    try {
      const response = await translationAPI.translate({
        text: inputText,
        source_language: sourceLang || undefined,
        target_language: targetLang,
      })
      setOutputText(response.data.translated_text)
      setDetectedLang(response.data.detected_language)
      setProcessingTime(response.data.processing_time)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!outputText) return
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `translation_${targetLang}_${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Downloaded!')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Language selectors bar */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 12,
        background: 'white',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '16px 20px',
      }}>
        <div style={{ flex: 1 }}>
          <LanguageSelector
            label="From"
            value={sourceLang}
            onChange={setSourceLang}
            excludeCode={targetLang}
            allowAuto
          />
        </div>

        <button
          onClick={handleSwapLanguages}
          disabled={!sourceLang}
          style={{
            ...iconBtnStyle,
            width: 40, height: 40,
            borderRadius: 10,
            background: 'var(--off-white)',
            border: '1px solid var(--border)',
            marginBottom: 0,
            opacity: !sourceLang ? 0.4 : 1,
          }}
          title="Swap languages"
        >
          <ArrowLeftRight size={16} />
        </button>

        <div style={{ flex: 1 }}>
          <LanguageSelector
            label="To"
            value={targetLang}
            onChange={setTargetLang}
            excludeCode={sourceLang}
          />
        </div>
      </div>

      {/* Translation boxes */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Input */}
        <div style={boxStyle}>
          <div style={boxHeaderStyle}>
            <span style={boxLabelStyle}>Input Text</span>
            {inputText && (
              <button onClick={() => setInputText('')} style={iconBtnStyle} title="Clear">
                <Trash2 size={14} />
              </button>
            )}
          </div>
          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Enter text to translate..."
            maxLength={5000}
            style={textareaStyle}
          />
          <div style={boxFooterStyle}>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              {inputText.length}/5000
            </span>
            {detectedLang && !sourceLang && (
              <span style={{
                display: 'flex', alignItems: 'center', gap: 5,
                fontSize: 12, color: 'var(--saffron)',
                background: 'rgba(255,107,53,0.08)',
                padding: '3px 10px', borderRadius: 99,
              }}>
                <Zap size={12} /> Detected: {getLanguageName(detectedLang)}
              </span>
            )}
          </div>
        </div>

        {/* Output */}
        <div style={{ ...boxStyle, background: outputText ? 'white' : 'var(--off-white)' }}>
          <div style={boxHeaderStyle}>
            <span style={boxLabelStyle}>Translation</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {outputText && <CopyButton text={outputText} />}
              {outputText && (
                <button onClick={handleDownload} style={iconBtnStyle} title="Download">
                  <Download size={15} />
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <div style={{
                width: 36, height: 36,
                border: '3px solid var(--border)',
                borderTopColor: 'var(--saffron)',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }} />
              <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Translating...</span>
            </div>
          ) : outputText ? (
            <div style={{ flex: 1, padding: '12px 14px', overflowY: 'auto' }}>
              <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                {outputText}
              </p>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Translation will appear here</p>
            </div>
          )}

          {processingTime && outputText && (
            <div style={boxFooterStyle}>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                ⚡ {processingTime}s
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Translate button */}
      <button
        onClick={handleTranslate}
        disabled={loading || !inputText.trim()}
        style={{
          padding: '14px 32px',
          background: loading || !inputText.trim()
            ? 'var(--border)'
            : 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
          border: 'none',
          borderRadius: 10,
          color: loading || !inputText.trim() ? 'var(--text-muted)' : 'white',
          fontSize: 15,
          fontWeight: 600,
          cursor: loading || !inputText.trim() ? 'not-allowed' : 'pointer',
          fontFamily: 'var(--font-sans)',
          transition: 'all 0.2s ease',
          boxShadow: loading || !inputText.trim() ? 'none' : 'var(--shadow-saffron)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          alignSelf: 'center',
        }}
      >
        <Languages size={18} />
        {loading ? 'Translating...' : 'Translate'}
      </button>
    </div>
  )
}

// ─── File Translator ───────────────────────────────────────────────────────────

function FileTranslator() {
  const [sourceLang, setSourceLang] = useState(null)
  const [targetLang, setTargetLang] = useState('hin_Deva')
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  const handleFileDrop = (e) => {
    e.preventDefault()
    const dropped = e.dataTransfer.files[0]
    if (dropped) setFile(dropped)
  }

  const handleTranslate = async () => {
    if (!file || !targetLang) {
      toast.error('Please select a file and target language')
      return
    }
    const formData = new FormData()
    formData.append('file', file)
    formData.append('target_language', targetLang)
    if (sourceLang) formData.append('source_language', sourceLang)
    setLoading(true)
    setResult(null)
    try {
      const response = await fileAPI.translateFile(formData)
      setResult(response.data)
      toast.success('File translated successfully!')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!result) return
    const blob = new Blob([result.translated_text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `translated_${file.name.replace(/\.[^/.]+$/, '')}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Language selectors */}
      <div style={{
        display: 'flex',
        gap: 12,
        background: 'white',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '16px 20px',
      }}>
        <div style={{ flex: 1 }}>
          <LanguageSelector label="From" value={sourceLang} onChange={setSourceLang} excludeCode={targetLang} allowAuto />
        </div>
        <div style={{ flex: 1 }}>
          <LanguageSelector label="To" value={targetLang} onChange={setTargetLang} excludeCode={sourceLang} />
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleFileDrop}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${file ? 'var(--saffron)' : 'var(--border)'}`,
          borderRadius: 12,
          padding: 48,
          textAlign: 'center',
          cursor: 'pointer',
          background: file ? 'rgba(255,107,53,0.03)' : 'white',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.pdf,.docx"
          onChange={(e) => setFile(e.target.files?.[0])}
          style={{ display: 'none' }}
        />
        <Upload size={36} color={file ? 'var(--saffron)' : 'var(--text-muted)'} style={{ margin: '0 auto 12px' }} />
        {file ? (
          <div>
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{file.name}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              {(file.size / 1024).toFixed(1)} KB
            </p>
          </div>
        ) : (
          <div>
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
              Drop your file here or click to browse
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              Supports TXT (5MB), PDF (10MB), DOCX (10MB)
            </p>
          </div>
        )}
      </div>

      {/* Translate button */}
      <button
        onClick={handleTranslate}
        disabled={loading || !file}
        style={{
          ...translateBtnStyle,
          background: loading || !file ? 'var(--border)' : 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
          color: loading || !file ? 'var(--text-muted)' : 'white',
          cursor: loading || !file ? 'not-allowed' : 'pointer',
          boxShadow: loading || !file ? 'none' : 'var(--shadow-saffron)',
          alignSelf: 'center',
        }}
      >
        <FileText size={17} />
        {loading ? 'Translating file...' : 'Translate File'}
      </button>

      {/* Result */}
      {result && (
        <div style={{ ...boxStyle, background: 'white' }}>
          <div style={boxHeaderStyle}>
            <span style={boxLabelStyle}>Translation Result</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <CopyButton text={result.translated_text} />
              <button onClick={handleDownload} style={iconBtnStyle} title="Download">
                <Download size={15} />
              </button>
            </div>
          </div>
          <div style={{ padding: '12px 16px', overflowY: 'auto', maxHeight: 320 }}>
            <p style={{ fontSize: 14, lineHeight: 1.9, whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>
              {result.translated_text}
            </p>
          </div>
          <div style={{ ...boxFooterStyle, borderTop: '1px solid var(--border)', padding: '10px 16px' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              {result.word_count} words • ⚡ {result.processing_time}s
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Image Translator ─────────────────────────────────────────────────────────

function ImageTranslator() {
  const [targetLang, setTargetLang] = useState('hin_Deva')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  const handleFileChange = (f) => {
    if (!f) return
    setFile(f)
    setResult(null)
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target.result)
    reader.readAsDataURL(f)
  }

  const handleTranslate = async () => {
    if (!file || !targetLang) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('target_language', targetLang)
    setLoading(true)
    setResult(null)
    try {
      const response = await fileAPI.translateImage(formData)
      setResult(response.data)
      toast.success('Image text extracted and translated!')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ maxWidth: 300 }}>
        <LanguageSelector label="Translate To" value={targetLang} onChange={setTargetLang} />
      </div>

      {/* Image upload area */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFileChange(e.dataTransfer.files[0]) }}
          style={{
            border: `2px dashed ${preview ? 'var(--saffron)' : 'var(--border)'}`,
            borderRadius: 12,
            cursor: 'pointer',
            overflow: 'hidden',
            minHeight: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'white',
            position: 'relative',
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            style={{ display: 'none' }}
          />
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              style={{ width: '100%', height: '100%', objectFit: 'contain', maxHeight: 300 }}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <Image size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                Upload image with text
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>PNG, JPG, JPEG, WEBP · max 5MB</p>
            </div>
          )}
        </div>

        {/* OCR + Translation result */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {result ? (
            <>
              <div style={{ ...boxStyle, flex: 1 }}>
                <div style={boxHeaderStyle}>
                  <span style={boxLabelStyle}>Extracted Text</span>
                  <CopyButton text={result.extracted_text} />
                </div>
                <div style={{ padding: '10px 14px', flex: 1, overflowY: 'auto' }}>
                  <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                    {result.extracted_text}
                  </p>
                </div>
              </div>
              <div style={{ ...boxStyle, flex: 1, background: 'rgba(255,107,53,0.02)' }}>
                <div style={boxHeaderStyle}>
                  <span style={boxLabelStyle}>Translation</span>
                  <CopyButton text={result.translated_text} />
                </div>
                <div style={{ padding: '10px 14px', flex: 1, overflowY: 'auto' }}>
                  <p style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                    {result.translated_text}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-muted)', fontSize: 14, flexDirection: 'column', gap: 10,
            }}>
              {loading ? (
                <>
                  <div style={{
                    width: 36, height: 36,
                    border: '3px solid var(--border)',
                    borderTopColor: 'var(--saffron)',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }} />
                  <span>Extracting & translating...</span>
                </>
              ) : (
                <span>Results will appear here</span>
              )}
            </div>
          )}
        </div>
      </div>

      <button
        onClick={handleTranslate}
        disabled={loading || !file}
        style={{
          ...translateBtnStyle,
          background: loading || !file ? 'var(--border)' : 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
          color: loading || !file ? 'var(--text-muted)' : 'white',
          cursor: loading || !file ? 'not-allowed' : 'pointer',
          boxShadow: loading || !file ? 'none' : 'var(--shadow-saffron)',
          alignSelf: 'center',
        }}
      >
        <Image size={17} />
        {loading ? 'Processing...' : 'Extract & Translate'}
      </button>
    </div>
  )
}

// ─── Multi-language Translator ────────────────────────────────────────────────

function MultiTranslator() {
  const [sourceLang, setSourceLang] = useState(null)
  const [targetLangs, setTargetLangs] = useState(['hin_Deva', 'tel_Telu', 'tam_Taml'])
  const [inputText, setInputText] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)

  const addLanguage = () => {
    const available = LANGUAGES.find(l =>
      l.code !== sourceLang && !targetLangs.includes(l.code)
    )
    if (available) setTargetLangs([...targetLangs, available.code])
  }

  const removeLanguage = (code) => {
    if (targetLangs.length <= 1) return
    setTargetLangs(targetLangs.filter(l => l !== code))
  }

  const updateLanguage = (oldCode, newCode) => {
    setTargetLangs(targetLangs.map(l => l === oldCode ? newCode : l))
  }

  const handleTranslate = async () => {
    if (!inputText.trim() || targetLangs.length === 0) return
    setLoading(true)
    setResults([])
    try {
      const response = await translationAPI.translateMulti({
        text: inputText,
        source_language: sourceLang || undefined,
        target_languages: targetLangs,
      })
      setResults(response.data.results)
      toast.success(`Translated into ${response.data.results.length} languages!`)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Source */}
      <div style={{
        background: 'white',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ width: 200 }}>
            <LanguageSelector label="From" value={sourceLang} onChange={setSourceLang} allowAuto />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Input Text
            </label>
            <textarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder="Enter text to translate into multiple languages..."
              maxLength={2000}
              rows={3}
              style={{ ...textareaStyle, minHeight: 'unset', border: '1.5px solid var(--border)', borderRadius: 8 }}
            />
          </div>
        </div>

        {/* Target languages */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Translate To ({targetLangs.length} languages)
            </label>
            {targetLangs.length < 10 && (
              <button onClick={addLanguage} style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 7,
                border: '1px solid var(--border)', background: 'var(--off-white)',
                cursor: 'pointer', fontSize: 12, fontWeight: 600,
                color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)',
              }}>
                <Plus size={13} /> Add Language
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {targetLangs.map((code, i) => (
              <div key={code} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 180 }}>
                  <LanguageSelector
                    value={code}
                    onChange={(newCode) => updateLanguage(code, newCode)}
                    excludeCode={sourceLang}
                  />
                </div>
                {targetLangs.length > 1 && (
                  <button onClick={() => removeLanguage(code)} style={{ ...iconBtnStyle, color: 'var(--error)' }}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={handleTranslate}
        disabled={loading || !inputText.trim()}
        style={{
          ...translateBtnStyle,
          background: loading || !inputText.trim() ? 'var(--border)' : 'linear-gradient(135deg, var(--saffron), var(--saffron-dark))',
          color: loading || !inputText.trim() ? 'var(--text-muted)' : 'white',
          cursor: loading || !inputText.trim() ? 'not-allowed' : 'pointer',
          boxShadow: loading || !inputText.trim() ? 'none' : 'var(--shadow-saffron)',
          alignSelf: 'center',
        }}
      >
        <Globe2 size={17} />
        {loading ? 'Translating...' : `Translate to ${targetLangs.length} Languages`}
      </button>

      {/* Results grid */}
      {results.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {results.map((r) => (
            <div key={r.language_code} style={{
              background: 'white',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '14px 16px',
              animation: 'fadeIn 0.3s ease',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                    {r.language_name}
                  </span>
                </div>
                <CopyButton text={r.translated_text} />
              </div>
              <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-primary)' }}>
                {r.translated_text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Shared Styles ──────────────────────────────────────────────────────────

const boxStyle = {
  background: 'white',
  border: '1px solid var(--border)',
  borderRadius: 12,
  display: 'flex',
  flexDirection: 'column',
  minHeight: 280,
  overflow: 'hidden',
}

const boxHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 14px 8px',
  borderBottom: '1px solid var(--off-white)',
}

const boxLabelStyle = {
  fontSize: 11,
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
}

const boxFooterStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '8px 14px',
  borderTop: '1px solid var(--off-white)',
}

const textareaStyle = {
  flex: 1,
  width: '100%',
  padding: '12px 14px',
  border: 'none',
  outline: 'none',
  resize: 'none',
  fontFamily: 'var(--font-sans)',
  fontSize: 15,
  lineHeight: 1.7,
  color: 'var(--text-primary)',
  background: 'transparent',
  minHeight: 200,
}

const iconBtnStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  borderRadius: 7,
  border: '1px solid var(--border)',
  background: 'var(--off-white)',
  cursor: 'pointer',
  color: 'var(--text-muted)',
  transition: 'all 0.2s ease',
  fontFamily: 'var(--font-sans)',
}

const translateBtnStyle = {
  padding: '13px 28px',
  border: 'none',
  borderRadius: 10,
  fontSize: 14,
  fontWeight: 600,
  fontFamily: 'var(--font-sans)',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}
