export * from './db';
export * from './storage';
export * from './autosave';
export * from './backup';
export * from './settings';
export * from './projects';
export async function initPersistence() {
  const { cleanupTrash, loadLastProjectOrCreate } = await import('./projects');
  await cleanupTrash();
  return await loadLastProjectOrCreate();
}
