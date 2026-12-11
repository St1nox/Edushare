export type Role = 'student' | 'teacher' | 'moderator' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  /** В демо-режиме пароль хранится в открытом виде; в рабочей версии авторизацию выполняет Firebase Authentication. */
  password: string;
  role: Role;
  group?: string;
  uploadBlocked: boolean;
  createdAt: string;
}

export type PublicUser = Omit<User, 'password'>;

export type FileType = 'pdf' | 'doc' | 'docx' | 'ppt' | 'pptx' | 'txt';

export type MaterialStatus = 'published' | 'hidden';

export interface Material {
  id: string;
  title: string;
  discipline: string;
  semester: number;
  description: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  fileName: string;
  fileType: FileType;
  fileSize: number;
  /** true, если файл лежит в хранилище браузера (загружен пользователем); false — демо-материал без файла */
  hasStoredFile: boolean;
  downloads: number;
  status: MaterialStatus;
  hiddenReason?: string;
}

export interface Review {
  id: string;
  materialId: string;
  userId: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface MaterialWithStats extends Material {
  authorName: string;
  avgRating: number | null;
  reviewCount: number;
  official: boolean;
}

export interface LogEntry {
  id: string;
  at: string;
  userId: string;
  action: string;
  details: string;
}
