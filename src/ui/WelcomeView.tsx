import { useI18n } from '../i18n'
import { LanguageChips } from './ManageView'

/** First run on an empty database: pick a language, then example or empty list. */
export function WelcomeView({ onStart }: { onStart: (withExample: boolean) => void }) {
  const { t, lang, setLang } = useI18n()
  return (
    <div className="welcome">
      <h1>{t.welcomeTitle}</h1>
      <LanguageChips value={lang} onChange={setLang} />
      <p>{t.welcomeText}</p>
      <div className="welcome-actions">
        <button type="button" className="btn btn-primary" onClick={() => onStart(true)}>
          {t.startExample}
        </button>
        <button type="button" className="btn" onClick={() => onStart(false)}>
          {t.startEmpty}
        </button>
      </div>
    </div>
  )
}
