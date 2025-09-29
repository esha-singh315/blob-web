import fs from 'fs-extra';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
const dbFile = path.join(dataDir, 'db.json');

export async function ensureDataDir() {
  await fs.ensureDir(dataDir);
  if (!(await fs.pathExists(dbFile))) {
    await fs.writeJson(dbFile, { users: [], posts: [] }, { spaces: 2 });
  }
}

export async function readJsonDb() {
  await ensureDataDir();
  return await fs.readJson(dbFile);
}

export async function writeJsonDb(db) {
  await fs.writeJson(dbFile, db, { spaces: 2 });
}


