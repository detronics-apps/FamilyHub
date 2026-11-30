// Keeping this device and the family's Google Drive folder in agreement.
//
// The household is always saved on this device first (localStorage, as in
// v0.1), then written to the folder about a second later. Before writing, the
// folder is re-read and compared with the base - the copy both last agreed on -
// so another laptop's changes are merged, never overwritten (folder-sync.js).
//
// Status is never optimistic: "Saved to your Drive folder" only after the files
// were written there; otherwise "On this device only" or what is needed.

import { createFolderStore, FolderError, createMemoryStore } from '../folder-store.js';
import { syncHousehold, writeHousehold, fingerprint, PATHS, chooseRoot, FOREIGN_FOLDER } from '../folder-sync.js';
import { confirmAction } from './common.js';
import { mergeHousehold, resolveConflicts } from '../merge.js';
import { copyAppData } from '../collections.js';
import { normaliseRegistry, mergeRegistry } from '../miniapps.js';
import { stableStringify } from '../folder-store.js';
import { buildFamilyFile, collectAppFiles, familyFileName, parseFamilyFile, filesAsStore, PHONE_DIR, PHONE_FILE, isFromPhone } from '../family-file.js';
import { idbGet, idbSet, idbDel, createIdbStore, IDB_STUCK } from './idb.js';

import { KEYS } from '../storage.js';

const BASE_KEY = KEYS.folderBase;
const REG_BASE_KEY = KEYS.registryBase;
const FILE_BASE_KEY = KEYS.fileBase;
const FILE_BASE_FILES = 'fileBaseFiles';   // IndexedDB: the mini-app records this phone last agreed on (D-082)
const HANDLE_KEY = 'folder';
const DEBOUNCE_MS = 1000;
const PHONE_COPY_MS = 120000;   // the copy for phones is rebuilt at most every two minutes

export const folderSupported = () => typeof window.showDirectoryPicker === 'function';

/** Test mode (?folder=private): the browser's private storage stands in for the Drive folder. */
export const privateTestMode = () => new URLSearchParams(location.search).get('folder') === 'private';

const readJson = (key) => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
const writeJson = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* reported by the main save */ } };

export function createSync(ctx) {
  const deviceStore = createIdbStore();
  // On a phone, note when a mini-app record changed (the shopping list, a meal...), so "Send"
  // knows there is something to send - the household alone is not all of it (D-064).
  for (const m of ['write', 'remove']) {
    const original = deviceStore[m].bind(deviceStore);
    deviceStore[m] = async (...args) => { const r = await original(...args); if (!folderSupported()) writeJson(KEYS.phoneChanged, Date.now()); return r; };
  }
  let handle = null;
  let folder = null;          // folder store once permission is granted
  let timer = null;
  let running = null;
  let again = false;
  let phoneCopy = { at: 0, body: null };   // when the copy for phones was last checked, and what it held

  // Start in the mode last used, so nothing reads from the wrong place while the folder reconnects.
  const startInFolder = ctx.app.device.storageMode === 'folder';
  const s = {
    mode: startInFolder ? 'folder' : 'device',   // 'device' | 'folder'
    state: startInFolder ? 'saving' : 'device',  // device | saving | saved | reconnect | decision | first-connect | error
    folderName: startInFolder ? ctx.app.device.folderName : null,
    lastSavedAt: null,
    message: '',
    conflict: null,           // { household, conflicts, theirs }
    firstConnect: null,       // { theirs }
    lastReport: null,
  };

  // "Saving" and "Saved" are routine: only the header and the Drive notices change, so a form
  // being filled in is never rebuilt under the person typing (D-147). Anything that needs an
  // answer, or new data, redraws the whole page.
  const set = (patch) => {
    const routine = (patch.state === 'saving' || patch.state === 'saved') && (s.state === 'saving' || s.state === 'saved') && !patch.message;
    Object.assign(s, patch);
    if (routine && ctx.renderStatus) ctx.renderStatus(); else ctx.render();
  };

  /** Where mini-app records live right now. Null while the folder needs a click to reconnect. */
  function appStore() {
    if (s.mode === 'folder') return folder;      // null until the folder is reconnected
    return deviceStore;
  }

  async function pickFolder() {
    if (privateTestMode()) return navigator.storage.getDirectory();
    return window.showDirectoryPicker({ id: 'familyhub', mode: 'readwrite' });
  }

  // Which folder to keep: folder-sync.js's chooseRoot, asking first about someone else's files (D-131).
  const askForeign = () => confirmAction({ title: FOREIGN_FOLDER.title, text: FOREIGN_FOLDER.text, confirmLabel: FOREIGN_FOLDER.anyway, cancelLabel: FOREIGN_FOLDER.safe });
  const pickRoot = (picked) => chooseRoot(picked, askForeign);

  async function adopt(h) {
    handle = h;
    folder = createFolderStore(h);
    await idbSet(HANDLE_KEY, h).catch(() => {});
    const name = h.name || 'Family Hub test folder';
    ctx.setDevice({ storageMode: 'folder', folderName: name });
    Object.assign(s, { mode: 'folder', folderName: name });
  }

  /* ----------------------------------------------------------- connecting */

  async function connect() {
    let picked;
    let root = null;
    while (!root) {
      try {
        picked = await pickFolder();
      } catch (err) {
        if (err?.name === 'AbortError') return;              // they closed the picker
        set({ state: 'error', message: `The folder could not be opened: ${err.message}` });
        return;
      }
      root = await pickRoot(picked);                         // null: they chose to pick another folder
    }
    try {
      await adopt(root);
      writeJson(BASE_KEY, null);                             // a new folder: no agreed base yet
      writeJson(REG_BASE_KEY, null);
      // Mini-app records made on this device so far go into the folder too (newer wins).
      s.lastReport = await copyAppData(deviceStore, folder);
      await run();
    } catch (err) {
      fail(err);
    }
  }

  async function restore() {
    if (ctx.app.device.storageMode !== 'folder') return;
    s.mode = 'folder';
    s.folderName = ctx.app.device.folderName;
    try {
      const h = privateTestMode() ? await navigator.storage.getDirectory().then((d) => chooseRoot(d, async () => true)) : await idbGet(HANDLE_KEY);
      if (!h) { set({ state: 'reconnect', message: 'Choose your Family Hub folder again to keep saving to Drive.' }); return; }
      handle = h;
      const perm = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted';
      if (perm === 'granted') { folder = createFolderStore(h); await run(); } else set({ state: 'reconnect', message: '' });
    } catch (err) {
      // The remembered folder could not be read: choosing it again works without it (D-170).
      if (err?.code === IDB_STUCK) { set({ state: 'reconnect', message: 'The browser did not answer when Family Hub asked for your Drive folder. Press Reconnect and choose the Family Hub folder again - or close every Family Hub tab, close the browser completely and open it again.' }); return; }
      fail(err);
    }
  }

  /** The browser asks again after a restart; that needs a click. */
  async function reconnect() {
    if (!handle) return connect();
    try {
      const perm = handle.requestPermission ? await handle.requestPermission({ mode: 'readwrite' }) : 'granted';
      if (perm !== 'granted') { set({ state: 'reconnect', message: 'Permission was not given, so changes stay on this device.' }); return; }
      folder = createFolderStore(handle);
      await run();
    } catch (err) {
      fail(err);
    }
  }

  async function disconnect({ keepCopy = true } = {}) {
    if (keepCopy && folder) await copyAppData(folder, deviceStore).catch(() => {});
    await idbDel(HANDLE_KEY).catch(() => {});
    handle = null;
    folder = null;
    ctx.setDevice({ storageMode: 'device', folderName: null });
    writeJson(BASE_KEY, null);
    set({ mode: 'device', state: 'device', folderName: null, message: '', conflict: null, firstConnect: null });
  }

  /* -------------------------------------------------------------- syncing */

  function schedule() {
    if (s.mode !== 'folder') return;
    clearTimeout(timer);
    if (folder) { s.state = 'saving'; }
    timer = setTimeout(() => { run(); }, DEBOUNCE_MS);
  }

  async function run() {
    if (s.mode !== 'folder' || !folder || !ctx.app.household) return;
    if (s.conflict || s.firstConnect) return;                // waiting for the person
    if (running) { again = true; return running; }
    running = (async () => {
      try {
        if (s.state !== 'saving') set({ state: 'saving' });
        await syncOnce();
      } catch (err) {
        fail(err);
      } finally {
        running = null;
        if (again) { again = false; run(); }
      }
    })();
    return running;
  }

  async function syncOnce() {
    const base = readJson(BASE_KEY);
    const mine = ctx.app.household;
    const r = await syncHousehold(folder, { base, mine });

    if (r.status === 'first-connect') { set({ state: 'first-connect', firstConnect: { theirs: r.theirs } }); return; }
    if (r.status === 'conflict') { set({ state: 'decision', conflict: { household: r.household, conflicts: r.conflicts, theirs: r.theirs, mineAtDetection: mine } }); return; }
    if (r.status === 'adopted' || r.status === 'merged') {
      ctx.replaceHousehold(r.household, r.first
        ? `Now using ${r.household.household.name} from your Drive folder.`
        : r.status === 'adopted'
        ? 'Updated with changes made on another device.'
        : 'Changes from another device were merged with yours.');
    }
    writeJson(BASE_KEY, r.household);
    await syncRegistry();
    set({ state: 'saved', lastSavedAt: new Date(), message: '' });
    // Files dropped into the Import folder are brought in after a good save.
    try { await ctx.scanImports?.(); } catch (err) { console.warn('Import folder:', err); }
    // Then what phones sent back, and the fresh copy for phones to open (D-052).
    try { if (await bringInPhoneFiles()) return; await writePhoneCopy(); } catch (err) { console.warn('Phone folder:', err); }
  }

  const PHONE_README = `This folder is how phones share your family's data.

Family Hub.json - always the latest. Laptops with Family Hub open keep it up to date.
  On a phone: Family Hub, Settings, "Get latest", then choose this file.

Sending a phone's changes back: on the phone, Settings, "Send back", choose Drive,
and save into this Phone folder. The next time a laptop has Family Hub open, it adds
them in by itself and moves the file to "Brought in".
`;

  /** Keep Phone/Family Hub.json up to date - written only when what it holds has changed. */
  async function writePhoneCopy({ force = false } = {}) {
    if (!force && Date.now() - phoneCopy.at < PHONE_COPY_MS) return;
    phoneCopy.at = Date.now();
    const parts = { household: ctx.app.household, registry: ctx.app.registry, files: await collectAppFiles(folder) };
    const body = buildFamilyFile({ ...parts, now: new Date(0) });
    if (body === phoneCopy.body && !force) return;
    if ((await folder.read(`${PHONE_DIR}/README.txt`)) !== PHONE_README) await folder.write(`${PHONE_DIR}/README.txt`, PHONE_README);
    await folder.write(`${PHONE_DIR}/${PHONE_FILE}`, buildFamilyFile(parts));
    phoneCopy.body = body;
  }

  /**
   * Family files a phone saved into Phone/: combined in (everything from both kept),
   * then moved to "Brought in" so the same file is never added twice. True when a
   * question about something changed in both places is now waiting.
   */
  const shown = (v) => (v == null || v === '' ? '(empty)' : typeof v === 'object' ? JSON.stringify(v).slice(0, 40) : String(v));
  const appName = (file) => { const id = file.split('/')[1]; return ctx.app.registry.apps[id]?.name ?? id; };   // Data/<app>/...
  async function bringInPhoneFiles() {
    const files = ((await folder.list(PHONE_DIR)) ?? []).filter((e) => e.kind === 'file' && isFromPhone(e.name));
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '.');
    let waiting = false;
    for (const f of files) {
      const path = `${PHONE_DIR}/${f.name}`;
      const text = await folder.read(path);
      if (text == null) continue;
      const parsed = parseFamilyFile(text);
      const ours = parsed.ok && parsed.household.household.id === ctx.app.household.household.id;
      const dest = ours ? 'Brought in' : 'Not brought in';
      if (ours) {
        const r = await importFamilyFile(parsed, 'merge', { quiet: true });
        waiting ||= r.conflicts > 0;
        const clashes = r.report.conflicts.map((c) => `${c.path.at(-1)} in ${appName(c.file)}: kept ${shown(c.mine)}, the phone had ${shown(c.theirs)}`);
        ctx.flash({ id: `phone:${f.name}`, level: r.conflicts || clashes.length ? 'warn' : 'ok', text: [
          r.conflicts ? `Changes from a phone were added in - ${r.conflicts === 1 ? 'one thing was' : `${r.conflicts} things were`} changed in both places, so choose which to keep.` : 'Changes from a phone were added in.',
          clashes.length ? `Changed differently on both, so this laptop's was kept (change it by hand if the phone was right): ${clashes.join('; ')}.` : null,
        ].filter(Boolean).join(' ') });
      } else {
        const why = parsed.ok ? `it holds ${parsed.household.household.name}, not ${ctx.app.household.household.name}` : parsed.errors[0];
        ctx.flash({ id: `phone:${f.name}`, level: 'warn', text: `"${f.name}" in the Phone folder was not added in: ${why}. It was moved to Phone/Not brought in.` });
      }
      await folder.write(`${PHONE_DIR}/${dest}/${stamp} ${f.name}`, text);
      await folder.remove(path);
    }
    if (files.length) { phoneCopy.at = 0; ctx.render(); }
    return waiting;
  }

  async function syncRegistry() {
    const mine = normaliseRegistry(ctx.app.registry);
    const text = await folder.read(PATHS.installed);
    const theirs = text ? normaliseRegistry(JSON.parse(text)) : null;
    const base = readJson(REG_BASE_KEY);
    let next = mine;
    if (theirs && JSON.stringify(theirs) !== JSON.stringify(mine)) {
      if (base && JSON.stringify(mine) === JSON.stringify(normaliseRegistry(base))) next = theirs;
      else next = mergeRegistry(base, mine, theirs).registry;
    }
    if (JSON.stringify(next) !== JSON.stringify(mine)) ctx.replaceRegistry(next);
    if (!theirs || JSON.stringify(theirs) !== JSON.stringify(next)) await folder.write(PATHS.installed, stableStringify(next));
    writeJson(REG_BASE_KEY, next);
    // Starter apps ship with the app; their manifests are mirrored so the folder shows what is installed (D-018).
    for (const m of ctx.starterManifests()) {
      if (!next.apps[m.id]) continue;
      const path = `${PATHS.miniApps}/${m.name.replace(/[^A-Za-z0-9 _-]/g, '')}/manifest.json`;
      const text = stableStringify({ ...m, note: 'Comes with Family Hub. This copy shows what is installed; the app itself is part of Family Hub.' });
      if ((await folder.read(path)) !== text) await folder.write(path, text);
    }
  }

  function fail(err) {
    if (err instanceof FolderError && (err.kind === 'permission' || err.kind === 'missing-folder')) {
      folder = err.kind === 'permission' ? null : folder;
      set({ state: 'reconnect', message: err.kind === 'missing-folder'
        ? 'The Family Hub folder could not be found - it may have been moved or deleted. Choose it again.'
        : 'Family Hub needs your permission again to use the Drive folder.' });
      return;
    }
    set({ state: 'error', message: err?.message || String(err) });
  }

  /* ----------------------------------------------------- person decisions */

  /** First connect to a folder that already holds a family. */
  async function chooseFirstConnect(choice) {
    const theirs = s.firstConnect?.theirs;
    s.firstConnect = null;
    if (choice === 'cancel' || !theirs) { await disconnect({ keepCopy: false }); return; }
    if (choice === 'use') {
      ctx.replaceHousehold(theirs, `Now using ${theirs.household.name} from your Drive folder.`);
      writeJson(BASE_KEY, theirs);
      await run();
      return;
    }
    // Merge this device's family into the folder's (nothing from either side is lost).
    const { household, conflicts } = mergeHousehold(null, theirs, ctx.app.household);
    if (conflicts.length) { set({ state: 'decision', conflict: { household, conflicts, theirs, mineAtDetection: ctx.app.household } }); return; }
    await writeHousehold(folder, household);
    ctx.replaceHousehold(household, 'This device’s family was merged into the one in your Drive folder.');
    writeJson(BASE_KEY, household);
    await run();
  }

  async function resolveConflict(choices) {
    const c = s.conflict;
    if (!c) return;
    let resolved = resolveConflicts(c.household, c.conflicts, choices);
    // Anything done on this device while the question was open is kept on top.
    if (c.mineAtDetection && fingerprint(c.mineAtDetection) !== fingerprint(ctx.app.household)) {
      resolved = mergeHousehold(c.mineAtDetection, ctx.app.household, resolved).household;
    }
    s.conflict = null;
    try {
      if (folder && !c.fromFile) {
        await writeHousehold(folder, resolved);
        writeJson(BASE_KEY, resolved);
      }
      if (c.fromFile) await rememberFileBase(resolved);
      ctx.replaceHousehold(resolved, 'Your choices are saved.');
      if (folder) await run(); else set({ state: s.mode === 'folder' ? 'reconnect' : 'device' });
    } catch (err) { fail(err); }
  }

  /* ------------------------------------------------- backups, family file */

  /** Everything as one file. `withBase` adds the copy this device last agreed on - for a phone sending its changes back. */
  async function familyFileText({ withBase = false } = {}) {
    const store = appStore() ?? deviceStore;
    const base = withBase ? readJson(FILE_BASE_KEY) : null;
    const sameFamily = base?.household?.id === ctx.app.household.household.id;
    const baseFiles = withBase && sameFamily ? await idbGet(FILE_BASE_FILES).catch(() => null) : null;
    return buildFamilyFile({ household: ctx.app.household, registry: ctx.app.registry, files: await collectAppFiles(store), base: sameFamily ? base : null, baseFiles });
  }

  async function backupNow() {
    if (!folder) throw new Error('Connect your Drive folder first.');
    const name = familyFileName(ctx.app.household).replace(/^family-hub-/, 'backup-');
    await folder.write(`${PATHS.backups}/${name}`, await familyFileText());
    return name;
  }

  async function listBackups() {
    if (!folder) return [];
    return ((await folder.list(PATHS.backups)) ?? []).filter((e) => e.kind === 'file' && e.name.endsWith('.json')).map((e) => e.name).reverse();
  }

  async function readBackup(name) {
    return parseFamilyFile(await folder.read(`${PATHS.backups}/${name}`));
  }

  /**
   * Bring in a family file (from a phone, a backup, or another device).
   * `mode`: 'merge' keeps everything from both; 'replace' uses the file's household.
   * Mini-app records always merge (newer wins by rev).
   */
  async function importFamilyFile(parsed, mode, { quiet = false } = {}) {
    // The copy both sides last agreed on: the one the file says it started from, else the last one this device exchanged.
    const id = parsed.household.household.id;
    const base = [parsed.base, readJson(FILE_BASE_KEY)].find((b) => b?.household?.id === id) ?? null;
    let household = parsed.household;
    let conflicts = [];
    if (mode === 'merge') {
      ({ household, conflicts } = mergeHousehold(id === ctx.app.household.household.id ? base : null, ctx.app.household, parsed.household));
    }
    // The records both sides started from: the sender's (a phone's file), else what this phone last agreed on.
    const baseFiles = parsed.base?.household?.id === id && parsed.baseFiles ? parsed.baseFiles
      : readJson(FILE_BASE_KEY)?.household?.id === id ? await idbGet(FILE_BASE_FILES).catch(() => null) : null;
    const report = await copyAppData(filesAsStore(parsed), appStore() ?? deviceStore, baseFiles ? createMemoryStore(baseFiles) : null);
    if (parsed.registry) ctx.replaceRegistry(mergeRegistry(null, ctx.app.registry, parsed.registry).registry);
    if (conflicts.length) {
      set({ state: 'decision', conflict: { household, conflicts, theirs: parsed.household, fromFile: true, mineAtDetection: ctx.app.household } });
      return { conflicts: conflicts.length, report };
    }
    ctx.replaceHousehold(household, quiet ? null : 'The family file was brought in.');
    if (s.mode !== 'folder') await rememberFileBase(household);   // a phone remembers what it now agrees with
    schedule();
    return { conflicts: 0, report };
  }

  /** After saving a family file, remember it as the base for the next exchange. */
  async function rememberFileBase(household = ctx.app.household) {
    writeJson(FILE_BASE_KEY, household);
    if (!folderSupported()) await idbSet(FILE_BASE_FILES, await collectAppFiles(deviceStore)).catch(() => {});
  }

  // Coming back to the window: another laptop may have changed the folder.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
  window.addEventListener('focus', () => run());
  setInterval(() => { if (document.visibilityState === 'visible') run(); }, 60000);

  return {
    status: s,
    appStore, deviceStore: () => deviceStore, folderStore: () => folder,
    connect, restore, reconnect, disconnect, schedule, run,
    chooseFirstConnect, resolveConflict,
    backupNow, listBackups, readBackup, familyFileText, importFamilyFile, rememberFileBase,
    pending: () => s.mode === 'folder' && fingerprint(readJson(BASE_KEY)) !== fingerprint(ctx.app.household),
  };
}
