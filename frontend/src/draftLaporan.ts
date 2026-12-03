type Draft = {tipe: 'hilang' | 'ditemukan'; foto: File | null; kategori: string; lokasi: string; lokasiDetail: string; waktu: string; deskripsi: string; expires: number};
const KEY = 'foundit_draft_lapor';
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    const req = indexedDB.open('foundit_drafts', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('reports');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function transact<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try { return await new Promise<T>((resolve,reject) => {
    const tx = db.transaction('reports',mode);
    const req = action(tx.objectStore('reports'));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }); } finally { db.close(); }
}
export async function simpanDraft(data: Omit<Draft,'expires'>) {
  const key = sessionStorage.getItem(KEY) || Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  sessionStorage.setItem(KEY,key);
  await transact('readwrite', store => {
    const cursor = store.openCursor();
    cursor.onsuccess = () => { const c = cursor.result; if (c) { if (c.value.expires <= Date.now()) c.delete(); c.continue(); } };
    return store.put({...data,expires: Date.now()+30*60*1000},key);
  });
}
export async function hapusDraft() {
  const key = sessionStorage.getItem(KEY);
  if (!key) return;
  await transact('readwrite', store => store.delete(key));
  sessionStorage.removeItem(KEY);
}
export async function ambilDraft(): Promise<Draft | null> {
  const key = sessionStorage.getItem(KEY);
  if (!key) return null;
  const draft = await transact('readonly', store => store.get(key)) as Draft | undefined;
  await hapusDraft();
  return draft && draft.expires > Date.now() ? draft : null;
}
