type QueuedSnapshot = {
  user_id: number;
  revision: number;
  client_uuid: string;
  started_at: string;
};

export type StoredWorkout = {
  key: string;
  owner: number;
  session: string;
  snapshot: QueuedSnapshot;
  pending: boolean;
  error?: string;
};

const databaseName = 'ploshchadka-training';
let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('cache');
        request.result.createObjectStore('workouts', { keyPath: 'key' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          database = undefined;
        };
        resolve(request.result);
      };
    });
    void database.catch(() => { database = undefined; });
  }
  return database;
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function done(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function cached<T>(key: string): Promise<T | undefined> {
  const db = await openDatabase();
  return result(db.transaction('cache').objectStore('cache').get(key));
}

export async function cache<T>(key: string, value: T) {
  const db = await openDatabase();
  const tx = db.transaction('cache', 'readwrite');
  const finish = done(tx);
  tx.objectStore('cache').put(value, key);
  await finish;
}

export const getOwner = () => cached<number | null>('owner');
export const rememberOwner = (owner: number | null) => cache('owner', owner);
export const workoutKey = (owner: number, session: string) => owner + '/' + session;

export async function readWorkout<T extends StoredWorkout>(owner: number, session: string): Promise<T | undefined> {
  const db = await openDatabase();
  return result(db.transaction('workouts').objectStore('workouts').get(workoutKey(owner, session)));
}

export async function editWorkout<T extends StoredWorkout>(
  owner: number, session: string, update: (previous: T | undefined) => T | undefined,
): Promise<T | undefined> {
  const db = await openDatabase();
  const tx = db.transaction('workouts', 'readwrite');
  const finish = done(tx);
  const store = tx.objectStore('workouts');
  const key = workoutKey(owner, session);
  try {
    const next = await new Promise<T | undefined>((resolve, reject) => {
      const request = store.get(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        try {
          const current = request.result as T | undefined;
          const value = update(current);
          if (value) store.put(value);
          else if (current) store.delete(key);
          resolve(value);
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
    });
    await finish;
    return next;
  } catch (error) {
    await finish.catch(() => {});
    throw error;
  }
}

export async function ownerWorkouts(owner: number) {
  const db = await openDatabase();
  const matches = IDBKeyRange.bound(owner + '/', owner + '/\uffff');
  return result<StoredWorkout[]>(db.transaction('workouts').objectStore('workouts').getAll(matches));
}

export async function forgetAccountData() {
  const owner = await getOwner();
  if (owner == null) return;
  const db = await openDatabase();
  const tx = db.transaction(['cache', 'workouts'], 'readwrite');
  const finish = done(tx);
  const data = tx.objectStore('cache');
  data.delete('programme:' + owner);
  data.delete('history:' + owner);
  data.put(null, 'owner');
  tx.objectStore('workouts').delete(IDBKeyRange.bound(owner + '/', owner + '/\uffff'));
  await finish;
}
