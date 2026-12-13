import { useRef, useState } from 'react'
import { addTag, deleteTag, exportJson, importJson, moveTag, renameTag } from '../data/actions'
import { useItems, useTagSets, useTags } from '../data/hooks'
import type { Tag, TagSet } from '../data/types'
import { useToast } from './Toast'
import { LANG_CODES, LANGS, useI18n, useT } from '../i18n'

export function ManageView({ onClose }: { onClose: () => void }) {
  const tagSets = useTagSets()
  const t = useT()
  return (
    <div className="manage">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label={t.back} onClick={onClose}>
          ←
        </button>
        <h1 className="grow">{t.manage}</h1>
      </header>
      <div className="view">
        {tagSets.map((ts) => (
          <TagSetSection key={ts.id} tagSet={ts} />
        ))}
        <LanguageSection />
        <DataSection />
        <p className="version">Hamster v{__APP_VERSION__}</p>
      </div>
    </div>
  )
}

function TagSetSection({ tagSet }: { tagSet: TagSet }) {
  const tags = useTags(tagSet.id)
  const toast = useToast()
  const t = useT()
  const [label, setLabel] = useState('')
  const hint =
    tagSet.ui.groupsView === 'shopping'
      ? t.hintShopping
      : tagSet.ui.groupsView === 'home'
        ? t.hintHome
        : undefined

  return (
    <section className="group">
      <header className="group-head">
        <div className="group-title">
          <h2>{tagSet.label}</h2>
          {hint && <span className="group-sub">{hint}</span>}
        </div>
      </header>
      <ul className="rows">
        {tags.map((tag, i) => (
          <TagRow
            // remount when the label changes elsewhere (e.g. import, undo)
            key={`${tag.id}:${tag.label}`}
            tag={tag}
            first={i === 0}
            last={i === tags.length - 1}
            onDelete={() => toast(t.deleted(tag.label), deleteTag(tag.id))}
          />
        ))}
        <li className="row">
          <form
            className="tag-add"
            onSubmit={(e) => {
              e.preventDefault()
              if (addTag(tagSet.id, label)) setLabel('')
            }}
          >
            <input
              className="text-input"
              placeholder={t.newTag(tagSet.label)}
              aria-label={t.newTag(tagSet.label)}
              value={label}
              enterKeyHint="done"
              onChange={(e) => setLabel(e.target.value)}
            />
            <button type="submit" className="btn" disabled={!label.trim()}>
              {t.add}
            </button>
          </form>
        </li>
      </ul>
    </section>
  )
}

function TagRow({
  tag,
  first,
  last,
  onDelete,
}: {
  tag: Tag
  first: boolean
  last: boolean
  onDelete: () => void
}) {
  const [label, setLabel] = useState(tag.label)
  const t = useT()
  const save = () => {
    if (label.trim() && label !== tag.label) renameTag(tag.id, label)
    else setLabel(tag.label)
  }
  return (
    <li className="row tag-row">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <input
          className="tag-input"
          aria-label={t.renameTag(tag.label)}
          value={label}
          enterKeyHint="done"
          onChange={(e) => setLabel(e.target.value)}
          onBlur={save}
        />
      </form>
      <button
        type="button"
        className="icon-btn"
        aria-label={t.moveTagUp(tag.label)}
        disabled={first}
        onClick={() => moveTag(tag.id, -1)}
      >
        ▲
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={t.moveTagDown(tag.label)}
        disabled={last}
        onClick={() => moveTag(tag.id, 1)}
      >
        ▼
      </button>
      <button
        type="button"
        className="icon-btn danger"
        aria-label={t.deleteTag(tag.label)}
        onClick={onDelete}
      >
        🗑
      </button>
    </li>
  )
}

function DataSection() {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const itemCount = useItems().length
  const t = useT()

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hamster-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const doImport = async (file: File) => {
    try {
      const undo = await importJson(await file.text())
      toast(t.imported, undo)
    } catch (e) {
      toast(t.importFailed(e instanceof Error ? e.message : String(e)))
    }
  }

  return (
    <section className="group">
      <header className="group-head">
        <div className="group-title">
          <h2>{t.data}</h2>
          <span className="group-sub">{t.dataSummary(itemCount)}</span>
        </div>
      </header>
      <div className="data-actions">
        <button type="button" className="btn" onClick={doExport}>
          {t.exportJson}
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          {t.importJson}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void doImport(file)
          }}
        />
      </div>
      <p className="group-sub data-note">{t.importNote}</p>
    </section>
  )
}

function LanguageSection() {
  const { t, lang, setLang } = useI18n()
  return (
    <section className="group">
      <header className="group-head">
        <div className="group-title">
          <h2>{t.language}</h2>
          <span className="group-sub">{t.languageNote}</span>
        </div>
      </header>
      <LanguageChips value={lang} onChange={setLang} />
    </section>
  )
}

export function LanguageChips({
  value,
  onChange,
}: {
  value: string
  onChange: (lang: (typeof LANG_CODES)[number]) => void
}) {
  return (
    <div className="chips">
      {LANG_CODES.map((code) => (
        <button
          type="button"
          key={code}
          className="chip"
          lang={code}
          aria-pressed={value === code}
          onClick={() => onChange(code)}
        >
          {LANGS[code].langName}
        </button>
      ))}
    </div>
  )
}
