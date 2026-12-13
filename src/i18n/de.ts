import type { Messages } from './en'

export const de: Messages = {
  langName: 'Deutsch',

  titleHome: 'Zuhause',
  titleShop: 'Einkaufen',
  tabHome: 'Zuhause',
  tabShop: 'Einkauf',
  manage: 'Verwalten',
  back: 'Zurück',
  close: 'Schließen',
  cancel: 'Abbrechen',
  done: 'Fertig',
  undo: 'Rückgängig',
  dbError: (err) => `Die lokale Datenbank konnte nicht geöffnet werden: ${err}`,

  addPlaceholder: 'Artikel hinzufügen…',
  addLabel: 'Artikel hinzufügen',
  clear: 'Leeren',
  onList: 'auf der Liste',
  addNew: (name) => `+ „${name}“ hinzufügen`,
  addedToList: (name) => `${name} steht auf der Liste`,

  neededSummary: (n) => (n === 0 ? 'Nichts auf der Liste' : `${n} auf der Liste`),
  noLocation: 'Ohne Ort',
  emptyGroup: 'Noch keine Artikel',
  check: 'Prüfen',
  lastChecked: (days) =>
    days === undefined
      ? 'noch nie geprüft'
      : days === 0
        ? 'heute geprüft'
        : days === 1
          ? 'gestern geprüft'
          : `vor ${days} Tagen geprüft`,
  editItemLabel: (name) => `${name} bearbeiten`,

  nothingToBuy: 'Alles erledigt 🎉',
  otherDepartment: 'Sonstiges',
  bought: (name) => `${name} gekauft`,

  checkHint: 'Tippe alles an, was fehlt oder knapp wird.',
  missing: 'fehlt',
  noItemsIn: (label) => `Keine Artikel in ${label}`,
  checkDone: (n) => (n ? `Fertig (${n} fehlen)` : 'Fertig'),
  checked: (label, added) => `${label} geprüft${added ? ` · ${added} hinzugefügt` : ''}`,

  whereDoesItGo: (name) => `Wohin gehört „${name}“?`,
  editItem: 'Artikel bearbeiten',
  name: 'Name',
  none: 'Keine',
  onShoppingList: 'Auf der Einkaufsliste',
  position: (index, count, label) => `Position ${index} von ${count} in ${label}`,
  moveUp: 'Nach oben',
  moveDown: 'Nach unten',
  delete: 'Löschen',
  deleted: (name) => `${name} gelöscht`,
  errEmptyName: 'Der Name darf nicht leer sein',
  errNameExists: (name) => `„${name}“ gibt es schon`,

  amount: 'Menge',
  pieces: 'Stk.',
  units: {
    g: 'g',
    kg: 'kg',
    ml: 'ml',
    l: 'l',
    pack: 'Pck.',
    bottle: 'Fl.',
    jar: 'Glas',
    can: 'Dose',
  },
  less: 'Weniger',
  more: 'Mehr',
  clearAmount: 'Keine Menge',

  hintShopping: 'Reihenfolge = dein Weg durch den Laden.',
  hintHome: 'Gruppiert die Ansichten Zuhause und Prüfen.',
  newTag: (setLabel) => `${setLabel} hinzufügen…`,
  add: 'Hinzufügen',
  renameTag: (label) => `${label} umbenennen`,
  moveTagUp: (label) => `${label} nach oben`,
  moveTagDown: (label) => `${label} nach unten`,
  deleteTag: (label) => `${label} löschen`,
  data: 'Daten',
  dataSummary: (n) => `${n} Artikel, nur auf diesem Gerät gespeichert`,
  exportJson: 'JSON exportieren',
  importJson: 'JSON importieren…',
  importNote: 'Import ersetzt alles (direkt danach rückgängig machbar).',
  imported: 'Backup importiert',
  importFailed: (msg) => `Import fehlgeschlagen: ${msg}`,
  language: 'Sprache',
  languageNote: 'Ändert nur die App-Texte; Artikel und Tags behalten ihre Namen.',

  welcomeTitle: 'Willkommen bei Hamster',
  welcomeText:
    'Wähle eine Sprache. Hamster startet mit einer Beispielliste in dieser Sprache – umbenennen, löschen oder eigene Liste importieren geht jederzeit.',
  startExample: 'Mit Beispielliste starten',
  startEmpty: 'Mit leerer Liste starten',
}
