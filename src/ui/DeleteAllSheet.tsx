import { useState } from 'react'
import { deleteAllData } from '../data/actions'
import { useT } from '../i18n'
import { downloadBackup } from './downloadBackup'
import { Button, Field, TextInput } from './kit'
import { Sheet, SheetActions } from './Sheet'

/**
 * The one exception to "undo, never confirm": wiping everything is gated by
 * typing a word, with an export offered first.
 */
export function DeleteAllSheet({
  onClose,
  onDeleted,
}: {
  onClose: () => void
  onDeleted: () => void
}) {
  const t = useT()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const confirmed = typed.trim().toLocaleUpperCase() === t.deleteAllWord.toLocaleUpperCase()

  const run = async () => {
    setBusy(true)
    await deleteAllData()
    onDeleted()
  }

  return (
    <Sheet title={t.deleteAllTitle} onClose={onClose}>
      <p className="mb-3">{t.deleteAllText}</p>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button onClick={downloadBackup}>{t.exportJson}</Button>
        <span className="text-sm text-muted">{t.deleteAllExportHint}</span>
      </div>
      <Field legend={t.deleteAllConfirmLabel(t.deleteAllWord)}>
        <TextInput
          aria-label={t.deleteAllConfirmLabel(t.deleteAllWord)}
          className="w-full"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && confirmed && !busy && void run()}
        />
      </Field>
      <SheetActions>
        <Button onClick={onClose}>{t.cancel}</Button>
        <Button variant="danger" disabled={!confirmed || busy} onClick={() => void run()}>
          {t.deleteAllConfirm}
        </Button>
      </SheetActions>
    </Sheet>
  )
}
