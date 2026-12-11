import type { FileType, Role } from './types';

export const DISCIPLINES = [
  'Высшая математика',
  'Микроэкономика',
  'Макроэкономика',
  'Экономическая география',
  'Экономическая информатика',
  'История России',
  'Культура речи и деловое общение',
  'Статистика',
  'Бухгалтерский учёт',
  'Основы проектной деятельности',
] as const;

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const FILE_TYPES: FileType[] = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt'];

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 МБ (п. 4.1.2 ТЗ)

export const ROLE_LABELS: Record<Role, string> = {
  student: 'Студент',
  teacher: 'Преподаватель',
  moderator: 'Модератор',
  admin: 'Администратор',
};

/** Кто видит раздел «Аналитика» */
export const ANALYTICS_ROLES: Role[] = ['teacher', 'moderator', 'admin'];
/** Кто видит раздел «Модерация» */
export const MODERATION_ROLES: Role[] = ['moderator', 'admin'];

export const MIME_BY_TYPE: Record<FileType, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
};

export const STORAGE_KEY = 'edushare:v1';
