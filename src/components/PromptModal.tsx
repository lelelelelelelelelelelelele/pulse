import { useEffect, useState } from 'react'
import { Icon } from '../lib/icons'

interface PromptModalProps {
  title: string
  subtitle: string
  content: string
  fileName: string
  onClose: () => void
}

export function PromptModal({ title, subtitle, content, fileName, onClose }: PromptModalProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const copy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(content)
      ok = true
    } catch {
      // Fallback for non-secure contexts.
      const ta = document.createElement('textarea')
      ta.value = content
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
      document.body.removeChild(ta)
    }
    // Only confirm when a copy path actually succeeded; otherwise the user
    // still has the Download (.md) button.
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  const download = () => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <Icon name="copy" size={16} />
          <span className="a-label">{title}</span>
          <span className="sub">{subtitle}</span>
        </div>
        <pre className="modal-pre">{content}</pre>
        <div className="modal-foot">
          <span className="sub" style={{ color: 'var(--text-faint)', fontSize: 11.5 }}>
            Ready-to-paste context for Claude Code / Codex
          </span>
          <span className="spacer" />
          {copied && <span className="copied">✓ Copied</span>}
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <Icon name="close" size={14} />
            Close
          </button>
          <button className="btn btn-ghost btn-sm" onClick={download}>
            <Icon name="download" size={14} />
            .md
          </button>
          <button className="btn btn-primary btn-sm" onClick={copy}>
            <Icon name="copy" size={14} />
            Copy prompt
          </button>
        </div>
      </div>
    </div>
  )
}
