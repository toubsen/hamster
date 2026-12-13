import { useRef, useState } from 'react'
import { addTag, deleteTag, exportJson, importJson, moveTag, renameTag } from '../data/actions'
import { useItems, useTagSets, useTags } from '../data/hooks'
import type { Tag, TagSet } from '../data/types'
import { useToast } from './Toast'
import { LANG_CODES, LANGS, useI18n, useT } from '../i18n'
import { Button, Card, Chip, ChipRow, IconButton, SectionHeader, TextInput } from './kit'
import { TopBar } from './TopBar'
import { useHomeGrouping } from './useHomeGrouping'
import { SUBGROUP_MIN_ITEMS, type SubgroupMode } from '../data/queries'

export function ManageView({ onClose }: { onClose: () => void }) {
  const tagSets = useTagSets()
  const t = useT()
  return (
    <div className="pb-6">
      <TopBar title={t.manage} onBack={onClose} backLabel={t.back} />
      <div className="px-3">
        {tagSets.map((ts) => (
          <TagSetSection key={ts.id} tagSet={ts} />
        ))}
        <SubgroupSection />
        <LanguageSection />
        <DataSection />
        <p className="text-center text-xs text-muted">Hamster v{__APP_VERSION__}</p>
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
    <section className="mb-[18px]">
      <SectionHeader title={tagSet.label} sub={hint} />
      <Card>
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
        <li className="border-t border-line first:border-t-0">
          <form
            className="flex min-w-0 gap-2 p-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (addTag(tagSet.id, label)) setLabel('')
            }}
          >
            <TextInput
              placeholder={t.newTag(tagSet.label)}
              aria-label={t.newTag(tagSet.label)}
              value={label}
              enterKeyHint="done"
              onChange={(e) => setLabel(e.target.value)}
            />
            <Button type="submit" disabled={!label.trim()}>
              {t.add}
            </Button>
          </form>
        </li>
      </Card>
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
    <li className="flex items-center border-t border-line pr-1 first:border-t-0">
      <form
        className="flex min-w-0 flex-1"
        onSubmit={(e) => {
          e.preventDefault()
          save()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <input
          className="h-14 w-full min-w-0 bg-transparent px-3.5 outline-none focus:shadow-[inset_0_-2px_0_var(--color-accent)]"
          aria-label={t.renameTag(tag.label)}
          value={label}
          enterKeyHint="done"
          onChange={(e) => setLabel(e.target.value)}
          onBlur={save}
        />
      </form>
      <IconButton
        className="text-base!"
        aria-label={t.moveTagUp(tag.label)}
        disabled={first}
        onClick={() => moveTag(tag.id, -1)}
      >
        ▲
      </IconButton>
      <IconButton
        className="text-base!"
        aria-label={t.moveTagDown(tag.label)}
        disabled={last}
        onClick={() => moveTag(tag.id, 1)}
      >
        ▼
      </IconButton>
      <IconButton
        className="text-base! text-danger"
        aria-label={t.deleteTag(tag.label)}
        onClick={onDelete}
      >
        🗑
      </IconButton>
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
    <section className="mb-[18px]">
      <SectionHeader title={t.data} sub={t.dataSummary(itemCount)} />
      <div className="flex flex-wrap gap-2 px-1">
        <Button onClick={doExport}>{t.exportJson}</Button>
        <Button onClick={() => fileRef.current?.click()}>{t.importJson}</Button>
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
      <p className="mx-1 mt-2 text-sm text-muted">{t.importNote}</p>
    </section>
  )
}

function SubgroupSection() {
  const t = useT()
  const { subgroupMode, subgroupBy, setSubgroupMode } = useHomeGrouping()
  const options: Array<[SubgroupMode, string]> = [
    ['none', t.subgroupsNone],
    ['letter', t.subgroupsLetter],
  ]
  if (subgroupBy) options.push(['tagset', subgroupBy.label])
  return (
    <section className="mb-[18px]">
      <SectionHeader title={t.subgroups} sub={t.subgroupsNote(SUBGROUP_MIN_ITEMS - 1)} />
      <ChipRow>
        {options.map(([mode, label]) => (
          <Chip
            key={mode}
            aria-pressed={subgroupMode === mode}
            onClick={() => setSubgroupMode(mode)}
          >
            {label}
          </Chip>
        ))}
      </ChipRow>
    </section>
  )
}

function LanguageSection() {
  const { t, lang, setLang } = useI18n()
  return (
    <section className="mb-[18px]">
      <SectionHeader title={t.language} sub={t.languageNote} />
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
    <ChipRow>
      {LANG_CODES.map((code) => (
        <Chip key={code} lang={code} aria-pressed={value === code} onClick={() => onChange(code)}>
          {LANGS[code].langName}
        </Chip>
      ))}
    </ChipRow>
  )
}
