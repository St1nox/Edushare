import * as Yup from 'yup';
import { DISCIPLINES, MAX_FILE_SIZE } from './constants';
import { extOf } from './utils';

export const loginSchema = Yup.object({
  email: Yup.string().trim().email('Введите корректный e-mail').required('Введите e-mail'),
  password: Yup.string().required('Введите пароль'),
});

export const registerSchema = Yup.object({
  name: Yup.string().trim().min(3, 'Не меньше 3 символов').max(80, 'Не больше 80 символов').required('Введите имя'),
  email: Yup.string().trim().email('Введите корректный e-mail').required('Введите e-mail'),
  group: Yup.string().trim().max(20, 'Не больше 20 символов'),
  password: Yup.string().min(6, 'Пароль — не меньше 6 символов').required('Введите пароль'),
  confirm: Yup.string()
    .oneOf([Yup.ref('password')], 'Пароли не совпадают')
    .required('Повторите пароль'),
});

const base = {
  title: Yup.string().trim().min(5, 'Название — не меньше 5 символов').max(150, 'Не больше 150 символов').required('Укажите название'),
  discipline: Yup.string().oneOf([...DISCIPLINES], 'Выберите дисциплину из списка').required('Выберите дисциплину'),
  semester: Yup.number().min(1).max(8).required('Укажите семестр'),
  description: Yup.string().trim().max(2000, 'Описание — не больше 2000 символов'),
};

const fileRule = Yup.mixed<File>()
  .test('format', 'Допустимые форматы: PDF, DOC, DOCX, PPT, PPTX, TXT', (f) => !f || extOf(f.name) !== null)
  .test('size', 'Размер файла — не больше 50 МБ', (f) => !f || f.size <= MAX_FILE_SIZE)
  .test('empty', 'Файл пустой', (f) => !f || f.size > 0);

export const uploadSchema = Yup.object({ ...base, file: fileRule.required('Выберите файл') });
export const editSchema = Yup.object({ ...base, file: fileRule.nullable() });

export const reviewSchema = Yup.object({
  rating: Yup.number().min(1, 'Поставьте оценку от 1 до 5').max(5).required('Поставьте оценку'),
  text: Yup.string().trim().min(3, 'Отзыв — не меньше 3 символов').max(1000, 'Не больше 1000 символов').required('Напишите отзыв'),
});
