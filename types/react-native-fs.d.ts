/**
 * react-native-fs型定義
 */
declare module 'react-native-fs' {
  export const DocumentDirectoryPath: string;
  export const CachesDirectoryPath: string;
  export const TemporaryDirectoryPath: string;
  export const LibraryDirectoryPath: string;
  export const ExternalDirectoryPath: string;
  export const ExternalStorageDirectoryPath: string;
  export const DownloadDirectoryPath: string;
  export const PicturesDirectoryPath: string;

  export interface DownloadFileOptions {
    fromUrl: string;
    toFile: string;
    headers?: { [key: string]: string };
    background?: boolean;
    discretionary?: boolean;
    cacheable?: boolean;
    progressDivider?: number;
    progressInterval?: number;
    readTimeout?: number;
    connectionTimeout?: number;
    begin?: (res: DownloadBeginCallbackResult) => void;
    progress?: (res: DownloadProgressCallbackResult) => void;
  }

  export interface DownloadBeginCallbackResult {
    jobId: number;
    statusCode: number;
    contentLength: number;
    headers: { [key: string]: string };
  }

  export interface DownloadProgressCallbackResult {
    jobId: number;
    contentLength: number;
    bytesWritten: number;
  }

  export interface DownloadResult {
    jobId: number;
    statusCode: number;
    bytesWritten: number;
  }

  export interface DownloadFileResult {
    jobId: number;
    promise: Promise<DownloadResult>;
  }

  export interface StatResult {
    name: string;
    path: string;
    size: number;
    mode: number;
    ctime: number;
    mtime: number;
    originalFilepath: string;
    isFile: () => boolean;
    isDirectory: () => boolean;
  }

  export interface ReadDirItem {
    ctime: Date | undefined;
    mtime: Date | undefined;
    name: string;
    path: string;
    size: number;
    isFile: () => boolean;
    isDirectory: () => boolean;
  }

  export function exists(filepath: string): Promise<boolean>;
  export function mkdir(filepath: string, options?: { NSURLIsExcludedFromBackupKey?: boolean }): Promise<void>;
  export function unlink(filepath: string): Promise<void>;
  export function readFile(filepath: string, encoding?: string): Promise<string>;
  export function writeFile(filepath: string, contents: string, encoding?: string): Promise<void>;
  export function appendFile(filepath: string, contents: string, encoding?: string): Promise<void>;
  export function moveFile(filepath: string, destPath: string): Promise<void>;
  export function copyFile(filepath: string, destPath: string): Promise<void>;
  export function stat(filepath: string): Promise<StatResult>;
  export function readDir(dirpath: string): Promise<ReadDirItem[]>;
  export function downloadFile(options: DownloadFileOptions): DownloadFileResult;
  export function stopDownload(jobId: number): void;
  export function hash(filepath: string, algorithm: string): Promise<string>;
  export function touch(filepath: string, mtime?: Date, ctime?: Date): Promise<void>;
}
