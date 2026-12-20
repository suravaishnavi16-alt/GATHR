import { useState, type KeyboardEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { cn } from '../../utils/cn'

interface TagInputProps {
  id: string
  label: string
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  suggestions?: string[]
  error?: string
  hint?: string
  maxItems?: number
}

export function TagInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Type and press Enter',
  suggestions = [],
  error,
  hint,
  maxItems = 15,
}: TagInputProps) {
  const [draft, setDraft] = useState('')

  const addTag = (raw: string) => {
    const cleaned = raw.trim()
    if (!cleaned) return
    if (value.length >= maxItems) return
    const exists = value.some((item) => item.toLowerCase() === cleaned.toLowerCase())
    if (exists) {
      setDraft('')
      return
    }
    onChange([...value, cleaned])
    setDraft('')
  }

  const removeTag = (target: string) => {
    onChange(value.filter((item) => item !== target))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag(draft)
    }
  }

  const remainingSuggestions = suggestions.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
  )

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-[var(--gathr-text-primary)]">
        {label}
      </label>

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={cn(
            'gathr-control h-10 min-w-0 flex-1 px-3.5',
            error && 'border-[var(--gathr-crimson)]',
          )}
        />
        <button
          type="button"
          onClick={() => addTag(draft)}
          aria-label={`Add ${label}`}
          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[var(--gathr-bg-elevated)] px-3 text-xs font-medium text-white hover:bg-[#2E2E34] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-[var(--gathr-radius-sm)] border border-[#C3073F]/35 bg-[#6F2232]/30 px-2.5 py-1 text-xs font-medium text-white"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove ${tag}`}
                className="text-[var(--gathr-text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {remainingSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[var(--gathr-text-muted)]">Suggestions:</span>
          {remainingSuggestions.slice(0, 6).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addTag(item)}
              className="rounded-[var(--gathr-radius-sm)] border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-[var(--gathr-text-secondary)] hover:border-[#C3073F]/40 hover:text-white cursor-pointer"
            >
              + {item}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-[#FF5C85]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--gathr-text-muted)]">{hint}</p>}
    </div>
  )
}
