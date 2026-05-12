import { openDB, IDBPDatabase } from 'idb';
import { Song } from '@/types';

const DB_NAME = 'StreamLocalDB';
const STORE_NAME = 'songs';
const VERSION = 1;

export const initDB = async (): Promise<IDBPDatabase> => {
  return openDB(DB_NAME, VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
};

export const saveSongToDB = async (song: Song) => {
  const db = await initDB();
  // We store the file blob and metadata
  // Note: URL.createObjectURL is temporary, we store the File object itself
  await db.put(STORE_NAME, {
    ...song,
    url: '', // Don't store temporary URL
  });
};

export const getAllSongsFromDB = async (): Promise<Song[]> => {
  const db = await initDB();
  const songs = await db.getAll(STORE_NAME);
  return songs.map(song => ({
    ...song,
    url: URL.createObjectURL(song.file), // Regenerate temporary URL
  }));
};

export const deleteSongFromDB = async (id: string) => {
  const db = await initDB();
  await db.delete(STORE_NAME, id);
};
