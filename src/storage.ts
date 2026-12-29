import type { Project } from "./model.ts";
/** Resolve writes only once the IndexedDB transaction has committed. */
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("pocket-blocks", 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("games", { keyPath: "id" });
  req.onerror = () => reject(req.error);
  req.onsuccess = () => resolve(req.result);
});
async function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const database = await db;
  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction("games", mode),
      request = run(tx.objectStore("games"));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
export const save = (project: Project) =>
  transaction("readwrite", (s) => s.put(project));
export const projects = (): Promise<Project[]> =>
  transaction("readonly", (s) => s.getAll()).then((rows) =>
    rows.sort((a, b) => b.updated - a.updated),
  );
