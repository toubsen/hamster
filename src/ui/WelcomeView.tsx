import { useI18n } from '../i18n'
import { Button } from './kit'
import { LanguageChips } from './ManageView'

/** First run on an empty database: pick a language, then example or empty list. */
export function WelcomeView({ onStart }: { onStart: (withExample: boolean) => void }) {
  const { t, lang, setLang } = useI18n()
  return (
    <div className="flex flex-col gap-5 px-5 pt-[15dvh] pb-6">
      <h1 className="text-2xl font-bold">{t.welcomeTitle}</h1>
      <LanguageChips value={lang} onChange={setLang} />
      <p className="text-muted">{t.welcomeText}</p>
      <div className="flex flex-col gap-2.5">
        <Button variant="primary" onClick={() => onStart(true)}>
          {t.startExample}
        </Button>
        <Button onClick={() => onStart(false)}>{t.startEmpty}</Button>
      </div>
    </div>
  )
}
