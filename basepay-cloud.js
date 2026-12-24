/* Account files are stored together in the user's existing cloud save row.
   Guest progress always uses a separate browser-only save. */
(() => {
  'use strict';
  let account = null;
  let guest = false;
  const legacyGuestKey = 'basepayGuestSave:v1';
  const guestKeyFor = mode => 'basepayGuestSave:' + (mode === 'adult' ? 'adult' : 'youth') + ':v1';
  const restartKey = 'basepayGuestRestart:v1';
  const conflictKey = 'basepayCloudConflict:v1:';
  const slotCount = 3;
  const emptySlots = () => Array(slotCount).fill(null);
  const isSave = save => ['adult', 'youth'].includes(save?.mode)
    && Number.isFinite(Number(save.day)) && Number(save.day) >= 1;

  function status(label, error = false) {
    const el = document.getElementById('bp-save-status');
    if (!el) return;
    el.textContent = label;
    el.style.color = error ? 'var(--red)' : 'var(--text-dim)';
  }
  function readGuestSave(mode = 'youth') {
    const requestedMode = mode === 'adult' ? 'adult' : 'youth';
    let raw;
    try {
      raw = localStorage.getItem(guestKeyFor(requestedMode));
      if (raw === null) {
        const legacy = localStorage.getItem(legacyGuestKey);
        if (legacy === null) return {};
        const legacySave = JSON.parse(legacy);
        if (!isSave(legacySave) || !window.basepayIsGuestSave(legacySave)) {
          return { issue: 'Your guest save could not be read. It is still stored in this browser.', damaged: true };
        }
        // Migrate the original single guest save without discarding it when the
        // visitor chooses the other mode.
        localStorage.setItem(guestKeyFor(legacySave.mode), JSON.stringify(legacySave));
        localStorage.removeItem(legacyGuestKey);
        if (legacySave.mode === requestedMode) return { save: legacySave };
        return {};
      }
    } catch (_) {
      return { issue: 'Browser storage is unavailable or your guest save could not be read.', damaged: true };
    }
    try {
      const save = JSON.parse(raw);
      if (isSave(save) && save.mode === requestedMode && window.basepayIsGuestSave(save)) return { save };
    } catch (_) {}
    return { issue: 'Your guest save could not be read. It is still stored in this browser.', damaged: true };
  }
  function activateGuest(mode = 'youth') {
    logout();
    guest = true;
    const result = readGuestSave(mode);
    status(result.issue || 'Guest — this browser only', !!result.issue);
    return result;
  }
  function resetGuest() {
    if (!guest) throw new Error('Guest access required.');
    sessionStorage.setItem(restartKey, '1');
    try {
      localStorage.removeItem(legacyGuestKey);
      localStorage.removeItem(guestKeyFor('youth'));
      localStorage.removeItem(guestKeyFor('adult'));
    } catch (error) {
      sessionStorage.removeItem(restartKey);
      throw error;
    }
    guest = false;
  }
  function takeGuestRestart() {
    try {
      if (sessionStorage.getItem(restartKey) !== '1') return false;
      sessionStorage.removeItem(restartKey);
      return true;
    } catch (_) { return false; }
  }
  function accountSlots(saveData) {
    if (saveData == null) return emptySlots();
    if (isSave(saveData)) return [saveData, null, null];
    if (saveData.version === 2 && Array.isArray(saveData.slots)
      && saveData.slots.length === slotCount
      && saveData.slots.every(save => save === null || isSave(save))) {
      return saveData.slots;
    }
    throw new Error('The account save is in an unrecognised format.');
  }
  async function readFiles(session) {
    const {data, error} = await session.client.from('basepay_saves')
      .select('save_data, updated_at').eq('user_id', session.userId).maybeSingle();
    if (error) throw new Error('Could not load your save files. ' + error.message);
    return {slots: accountSlots(data?.save_data), updatedAt: data?.updated_at ?? null};
  }
  function cache(session, slots) {
    try {
      localStorage.setItem('basepayAccountSave:' + session.userId, JSON.stringify({version: 2, slots}));
    } catch (_) {}
  }

  function readConflictBackup(userId) {
    try {
      const value = JSON.parse(localStorage.getItem(conflictKey + userId) ?? 'null');
      if (value?.version !== 1 || !Number.isInteger(value.sourceSlot)
        || value.sourceSlot < 0 || value.sourceSlot >= slotCount || !isSave(value.save)) return null;
      return value;
    } catch (_) { return null; }
  }

  function saveConflictBackup(session) {
    if (!session?.pending || !Number.isInteger(session.slot)) return false;
    try {
      localStorage.setItem(conflictKey + session.userId, JSON.stringify({
        version: 1,
        sourceSlot: session.slot,
        save: structuredClone(session.pending),
        createdAt: new Date().toISOString()
      }));
      session.conflictBackupSaved = true;
      return true;
    } catch (_) {
      session.conflictBackupSaved = false;
      return false;
    }
  }

  function getConflictBackup() {
    const backup = account ? readConflictBackup(account.userId) : null;
    return backup ? {
      sourceSlot: backup.sourceSlot,
      mode: backup.save.mode,
      day: Number(backup.save.day),
      lessonsCompleted: Array.isArray(backup.save.lessonsCompleted) ? backup.save.lessonsCompleted.length : 0,
      createdAt: backup.createdAt
    } : null;
  }

  async function keepConflictBackup() {
    const session = account;
    if (!session) throw new Error('Sign in to restore this local save.');
    const backup = readConflictBackup(session.userId);
    if (!backup) throw new Error('No valid local recovery copy was found.');
    if (session.pending) {
      // The newest in-memory state is the one the user explicitly chose to recover.
      saveConflictBackup(session);
      session.pending = null;
      clearTimeout(session.timer);
    }
    const latest = readConflictBackup(session.userId);
    if (!latest) throw new Error('No valid local recovery copy was found.');
    const slots = await writeFile(session, latest.sourceSlot, latest.save, false, true);
    if (session !== account || !slots) throw new Error('Your session changed before the recovery copy could be saved.');
    session.slots = slots;
    cache(session, slots);
    localStorage.removeItem(conflictKey + session.userId);
    session.conflictBackupSaved = false;
    status('Local recovery copy restored to cloud ✓');
    return slots;
  }

  async function discardConflictBackup() {
    const session = account;
    if (!session) throw new Error('Sign in to manage this local recovery copy.');
    const {slots} = await readFiles(session);
    if (session !== account) throw new Error('Your session changed.');
    session.slots = slots;
    cache(session, slots);
    clearTimeout(session.timer);
    session.pending = null;
    localStorage.removeItem(conflictKey + session.userId);
    session.conflictBackupSaved = false;
    status('Local recovery copy discarded. The latest cloud save has been reloaded.');
    return slots;
  }
  async function activate(user, client) {
    logout();
    const session = {userId: user.id, client, slots: emptySlots(), slot: null, pending: null, timer: null, writing: null};
    account = session;
    status('Loading save files…');
    try {
      const {slots} = await readFiles(session);
      if (account !== session) return emptySlots();
      session.slots = slots;
      cache(session, slots);
      return slots;
    } catch (error) {
      if (account === session) account = null;
      throw error;
    }
  }
  async function listFiles() {
    const session = account;
    if (!session) throw new Error('Sign in to view your save files.');
    await flushPending(session);
    const {slots} = await readFiles(session);
    if (session !== account) throw new Error('Your session changed.');
    session.slots = slots;
    cache(session, slots);
    return slots;
  }
  function selectFile(index) {
    if (!account || !Number.isInteger(index) || index < 0 || index >= slotCount || account.pending) {
      throw new Error('Could not open the save file. Please try again.');
    }
    account.slot = index;
    const save = account.slots[index];
    status(save ? 'Cloud progress loaded' : 'New save file');
    return save ? structuredClone(save) : null;
  }
  async function createFile(save) {
    const session = account;
    const slot = session?.slot;
    if (!session || slot === null || session.slots[slot]) throw new Error('Choose an empty save file first.');
    try {
      const slots = await writeFile(session, slot, save, true);
      if (session !== account || !slots) throw new Error('Your session changed.');
      session.slots = slots;
      cache(session, slots);
      status('Saved to cloud ✓');
    } catch (error) {
      if (session === account) {
        session.pending = structuredClone(save);
        const preserved = saveConflictBackup(session);
        if (preserved) session.pending = null;
        status(preserved
          ? (error.message || 'Could not create the cloud save.') + ' A local recovery copy has been kept in this browser.'
          : (error.message || 'Could not create the cloud save.') + ' Keep this page open; the local copy could not be preserved.',
        true);
      }
      throw error;
    }
  }
  function enqueue(save) {
    if (!save) return;
    if (guest) {
      const {issue, damaged} = readGuestSave(save.mode);
      if (damaged) {
        status('Guest — temporary progress. The unreadable save is still stored in this browser.', true);
        return;
      }
      if (issue) { status(issue, true); return; }
      try {
        localStorage.setItem(guestKeyFor(save.mode), JSON.stringify(save));
        status('Guest — saved in this browser only');
      } catch (_) { status('Guest — storage unavailable; progress will be lost when you leave', true); }
      return;
    }
    const session = account;
    if (!session || session.slot === null) return;
    session.pending = structuredClone(save);
    const slots = session.slots.slice();
    slots[session.slot] = session.pending;
    cache(session, slots);
    status('Saving…');
    clearTimeout(session.timer);
    session.timer = setTimeout(() => flush(session), 400);
  }
  function stableStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}';
  }

  async function writeFile(session, slot, save, isNew, force = false) {
    const table = () => session.client.from('basepay_saves');
    // Apply this file to the latest row. A write to another file on a
    // different device must not be lost between this read and the update.
    for (let attempt = 0; attempt < 4 && session === account; attempt++) {
      const {slots, updatedAt} = await readFiles(session);
      if (session !== account) return null;
      if (isNew && slots[slot]) {
        throw new Error('This file was started on another device. Your progress here could not be uploaded.');
      }
      if (!isNew && !(force && attempt === 0) && stableStringify(slots[slot]) !== stableStringify(session.slots[slot])) {
        throw new Error('This save file changed on another device. Reload the latest cloud copy before saving again to avoid overwriting progress.');
      }
      slots[slot] = save;
      const save_data = {version: 2, slots};
      if (updatedAt === null) {
        const {error} = await table().insert({user_id: session.userId, save_data});
        if (!error) return slots;
        if (error.code !== '23505') throw error;
      } else {
        const updated_at = new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString();
        const {data, error} = await table().update({save_data, updated_at})
          .eq('user_id', session.userId).eq('updated_at', updatedAt).select('updated_at');
        if (error) throw error;
        if (data.length) return slots;
      }
    }
    throw new Error('Could not save because the cloud copy changed. Please try again.');
  }
  function flush(session = account) {
    if (!session || session !== account || !session.pending) return;
    if (session.writing) return session.writing;
    clearTimeout(session.timer);
    const {slot, pending} = session;
    session.writing = writeFile(session, slot, pending, false).then(slots => {
      if (session !== account || !slots) return;
      session.slots = slots;
      if (session.pending === pending) {
        session.pending = null;
        cache(session, slots);
        status('Saved to cloud ✓');
      } else {
        const cached = slots.slice();
        cached[slot] = session.pending;
        cache(session, cached);
        session.timer = setTimeout(() => flush(session), 100);
      }
    }).catch(error => {
      if (session === account) {
        if (error?.message?.includes('changed on another device')) {
          const preserved = saveConflictBackup(session);
          if (preserved) session.pending = null;
          status(preserved
            ? error.message + ' A local recovery copy has been kept in this browser.'
            : error.message + ' The local copy could not be preserved. Keep this page open and do not sign out or refresh.',
          true);
        } else {
          status(error.message || 'Could not save your progress. Please try again.', true);
        }
      }
    }).finally(() => { session.writing = null; });
    return session.writing;
  }
  async function flushPending(session = account) {
    if (!session) return;
    clearTimeout(session.timer);
    for (let i = 0; i < 3 && session.pending; i++) await flush(session);
    if (session.pending) throw new Error('Your latest progress is waiting to upload. Check the save status and try again.');
  }
  async function beforeSignOut() {
    const session = account;
    if (!session) return;
    try {
      await flushPending(session);
    } catch (error) {
      if (session.conflictBackupSaved) {
        session.pending = null;
        status('Your unsaved progress was preserved as a local recovery copy. Sign in again to restore it.', true);
        return;
      }
      throw error;
    }
  }

  function logout() {
    guest = false;
    if (account?.pending) saveConflictBackup(account);
    clearTimeout(account?.timer);
    account = null;
    status('');
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.BasePayCloud = {
    activate, activateGuest, enqueue, flush, beforeSignOut, logout,
    listFiles, selectFile, createFile, readGuestSave, resetGuest, takeGuestRestart,
    getConflictBackup, keepConflictBackup, discardConflictBackup, userId: () => account?.userId,
  };
})();
