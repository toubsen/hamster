import type { UnitKey } from '../data/types'

/** English UI strings. The source of truth for keys: other languages must match its shape. */
export const en = {
  langName: 'English',

  // app shell
  titleHome: 'At home',
  titleShop: 'Shopping',
  tabHome: 'Home',
  tabShop: 'Shop',
  manage: 'Manage',
  back: 'Back',
  close: 'Close',
  cancel: 'Cancel',
  done: 'Done',
  undo: 'Undo',
  dbError: (err: string) => `Could not open the local database: ${err}`,

  // quick add
  addPlaceholder: 'Add item…',
  addLabel: 'Add item',
  clear: 'Clear',
  onList: 'on list',
  addNew: (name: string) => `+ Add “${name}”`,
  addedToList: (name: string) => `${name} added to the list`,

  // home
  neededSummary: (n: number) => (n === 0 ? 'Nothing on the list' : `${n} on the list`),
  clearList: 'Clear list',
  clearedList: (n: number) =>
    n === 1 ? 'Took 1 item off the list' : `Took ${n} items off the list`,
  noLocation: 'No location',
  groupBy: 'Group by',
  emptyGroup: 'No items here yet',
  jumpTo: 'Jump to section',
  editItemLabel: (name: string) => `Edit ${name}`,

  // shop
  nothingToBuy: 'Nothing to buy 🎉',
  otherDepartment: 'Other',
  bought: (name: string) => `Bought ${name}`,

  // new / edit item
  whereDoesItGo: (name: string) => `Where does “${name}” go?`,
  editItem: 'Edit item',
  name: 'Name',
  none: 'None',
  onShoppingList: 'On the shopping list',
  delete: 'Delete',
  deleted: (name: string) => `Deleted ${name}`,
  errEmptyName: 'Name cannot be empty',
  errNameExists: (name: string) => `“${name}” already exists`,

  // amounts
  amount: 'Amount',
  pieces: 'pcs',
  units: {
    g: 'g',
    kg: 'kg',
    ml: 'ml',
    l: 'l',
    pack: 'pack',
    bottle: 'bottle',
    jar: 'jar',
    can: 'can',
  } as Record<UnitKey, string>,
  less: 'Less',
  more: 'More',
  clearAmount: 'No amount',

  // manage
  hintShopping: 'Order = your walking route through the store.',
  hintHome: 'Default grouping for the Home view.',
  newTag: (setLabel: string) => `New ${setLabel.toLowerCase()}…`,
  add: 'Add',
  renameTag: (label: string) => `Rename ${label}`,
  moveTagUp: (label: string) => `Move ${label} up`,
  moveTagDown: (label: string) => `Move ${label} down`,
  deleteTag: (label: string) => `Delete ${label}`,
  data: 'Data',
  dataSummary: (n: number) => `${n} items, stored on this device only`,
  exportJson: 'Export JSON',
  importJson: 'Import JSON…',
  importNote: 'Import replaces everything (you can undo right after).',
  imported: 'Imported backup',
  importFailed: (msg: string) => `Import failed: ${msg}`,
  subgroups: 'Split long sections',
  subgroupsNote: (n: number) => `Home sections with more than ${n} items get sub-headers.`,
  subgroupsNone: 'Off',
  subgroupsLetter: 'A–Z',
  deleteAll: 'Delete all data…',
  deleteAllTitle: 'Delete all data?',
  deleteAllText:
    'This removes every item, department and location on this device and starts over with the welcome screen. It cannot be undone.',
  deleteAllExportHint: 'Save a backup first if you might want it back.',
  deleteAllWord: 'DELETE',
  deleteAllConfirmLabel: (word: string) => `Type ${word} to confirm`,
  deleteAllConfirm: 'Delete everything',
  language: 'Language',
  languageNote: 'Changes the app’s texts only; your items and tags keep their names.',

  // welcome (first run)
  welcomeTitle: 'Welcome to Hamster',
  welcomeText:
    'Pick a language. Hamster starts with an example list in that language – rename, delete or import your own any time.',
  startExample: 'Start with example list',
  startEmpty: 'Start with an empty list',
}

export type Messages = typeof en
