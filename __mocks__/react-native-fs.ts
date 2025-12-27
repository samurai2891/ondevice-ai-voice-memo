export const DocumentDirectoryPath = '/mock/documents';
export const CachesDirectoryPath = '/mock/caches';
export const TemporaryDirectoryPath = '/mock/temp';
export const LibraryDirectoryPath = '/mock/library';
export const ExternalDirectoryPath = '/mock/external';
export const ExternalStorageDirectoryPath = '/mock/external-storage';
export const DownloadDirectoryPath = '/mock/downloads';
export const PicturesDirectoryPath = '/mock/pictures';

export const exists = async () => false;
export const mkdir = async () => {};
export const unlink = async () => {};
export const readFile = async () => '';
export const writeFile = async () => {};
export const appendFile = async () => {};
export const moveFile = async () => {};
export const copyFile = async () => {};
export const stat = async () => ({
  name: 'test',
  path: '/mock/test',
  size: 0,
  mode: 0,
  ctime: 0,
  mtime: 0,
  originalFilepath: '/mock/test',
  isFile: () => true,
  isDirectory: () => false,
});
export const readDir = async () => [];
export const downloadFile = () => ({
  jobId: 1,
  promise: Promise.resolve({ jobId: 1, statusCode: 200, bytesWritten: 0 }),
});
export const stopDownload = () => {};
export const hash = async () => 'mock-hash';
export const touch = async () => {};
