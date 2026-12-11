import type { Material, Review, User, FileType } from './types';

/**
 * Тестовые данные EduShare. Генерируются детерминированно,
 * поэтому у всех пользователей демо-версии одинаковый начальный набор.
 */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const DEMO_PASSWORD = 'demo123';

export const seedUsers: User[] = [
  { id: 'u-admin', name: 'Админ Системы', email: 'admin@edushare.ru', password: 'admin123', role: 'admin', uploadBlocked: false, createdAt: '2026-09-01T09:00:00.000Z' },
  { id: 'u-mod', name: 'Морозова Елена', email: 'moder@edushare.ru', password: 'moder123', role: 'moderator', uploadBlocked: false, createdAt: '2026-09-01T09:10:00.000Z' },
  { id: 'u-t1', name: 'Петров Игорь Сергеевич', email: 'petrov@edushare.ru', password: DEMO_PASSWORD, role: 'teacher', uploadBlocked: false, createdAt: '2026-09-01T10:00:00.000Z' },
  { id: 'u-t2', name: 'Соколова Анна Викторовна', email: 'sokolova@edushare.ru', password: DEMO_PASSWORD, role: 'teacher', uploadBlocked: false, createdAt: '2026-09-02T10:00:00.000Z' },
  { id: 'u-s1', name: 'Иванов Дмитрий', email: 'ivanov@edushare.ru', password: DEMO_PASSWORD, role: 'student', group: 'ЭК-3-26-03', uploadBlocked: false, createdAt: '2026-09-03T12:00:00.000Z' },
  { id: 'u-s2', name: 'Кузнецова Мария', email: 'kuznetsova@edushare.ru', password: DEMO_PASSWORD, role: 'student', group: 'ЭК-3-26-03', uploadBlocked: false, createdAt: '2026-09-03T12:30:00.000Z' },
  { id: 'u-s3', name: 'Смирнов Алексей', email: 'smirnov@edushare.ru', password: DEMO_PASSWORD, role: 'student', group: 'ЭК-3-26-01', uploadBlocked: false, createdAt: '2026-09-04T08:00:00.000Z' },
  { id: 'u-s4', name: 'Попова Екатерина', email: 'popova@edushare.ru', password: DEMO_PASSWORD, role: 'student', group: 'ЭК-2-25-02', uploadBlocked: false, createdAt: '2026-09-05T15:00:00.000Z' },
  { id: 'u-s5', name: 'Волков Никита', email: 'volkov@edushare.ru', password: DEMO_PASSWORD, role: 'student', group: 'ЭК-3-26-02', uploadBlocked: true, createdAt: '2026-09-06T15:00:00.000Z' },
  { id: 'u-s6', name: 'Лебедева Ольга', email: 'student@edushare.ru', password: 'student123', role: 'student', group: 'ЭК-3-26-03', uploadBlocked: false, createdAt: '2026-09-07T11:00:00.000Z' },
];

interface Tpl { title: string; discipline: string; semester: number; type: FileType; author: string; desc: string }

const templates: Tpl[] = [
  { title: 'Конспект лекций: пределы и производные', discipline: 'Высшая математика', semester: 1, type: 'pdf', author: 'u-s2', desc: 'Полный конспект первых шести лекций: предел последовательности, замечательные пределы, производная и её применение.' },
  { title: 'Функции нескольких переменных — разбор типовых задач', discipline: 'Высшая математика', semester: 2, type: 'docx', author: 'u-s1', desc: 'Частные производные, градиент, экстремумы. 15 решённых задач по вариантам.' },
  { title: 'Методичка по линейной алгебре', discipline: 'Высшая математика', semester: 1, type: 'pdf', author: 'u-t1', desc: 'Официальное методическое пособие кафедры: матрицы, определители, СЛАУ.' },
  { title: 'Интегралы: шпаргалка', discipline: 'Высшая математика', semester: 2, type: 'txt', author: 'u-s3', desc: 'Таблица интегралов и основные методы интегрирования на одной странице.' },
  { title: 'Эластичность спроса — презентация к семинару', discipline: 'Микроэкономика', semester: 1, type: 'pptx', author: 'u-s4', desc: 'Слайды с примерами расчёта ценовой и перекрёстной эластичности.' },
  { title: 'Теория фирмы: издержки в краткосрочном периоде', discipline: 'Микроэкономика', semester: 1, type: 'pdf', author: 'u-t2', desc: 'Лекционный материал с графиками TC, AC, MC.' },
  { title: 'Рыночные структуры — сравнительная таблица', discipline: 'Микроэкономика', semester: 1, type: 'docx', author: 'u-s2', desc: 'Совершенная конкуренция, монополия, олигополия, монополистическая конкуренция.' },
  { title: 'Модель IS-LM: конспект', discipline: 'Макроэкономика', semester: 2, type: 'pdf', author: 'u-s3', desc: 'Вывод кривых IS и LM, фискальная и монетарная политика.' },
  { title: 'Инфляция и безработица — кривая Филлипса', discipline: 'Макроэкономика', semester: 2, type: 'pptx', author: 'u-t2', desc: 'Презентация к лекции 7.' },
  { title: 'Трудовые ресурсы России', discipline: 'Экономическая география', semester: 3, type: 'pptx', author: 'u-s1', desc: 'Численность, структура занятости, региональные различия. Презентация к блоку 1–3.' },
  { title: 'Газовая промышленность: размещение и экспорт', discipline: 'Экономическая география', semester: 3, type: 'pptx', author: 'u-s2', desc: 'Основные месторождения, трубопроводы, направления экспорта.' },
  { title: 'Лесопромышленный комплекс', discipline: 'Экономическая география', semester: 3, type: 'pdf', author: 'u-s4', desc: 'Лесные ресурсы, лесопиление, целлюлозно-бумажная промышленность.' },
  { title: 'Транспортная система РФ', discipline: 'Экономическая география', semester: 3, type: 'docx', author: 'u-s6', desc: 'Виды транспорта, грузооборот, ключевые коридоры.' },
  { title: 'Excel для экономистов: ВПР и сводные таблицы', discipline: 'Экономическая информатика', semester: 1, type: 'pdf', author: 'u-s3', desc: 'Пошаговые инструкции со скриншотами.' },
  { title: 'Лабораторная №3: базы данных в Access', discipline: 'Экономическая информатика', semester: 2, type: 'docx', author: 'u-s1', desc: 'Пример выполнения с отчётом.' },
  { title: 'Основы SQL — краткий справочник', discipline: 'Экономическая информатика', semester: 2, type: 'txt', author: 'u-t1', desc: 'SELECT, JOIN, GROUP BY с примерами.' },
  { title: 'Опричнина: причины и последствия', discipline: 'История России', semester: 1, type: 'pptx', author: 'u-s5', desc: 'Презентация к семинару.' },
  { title: 'Реформы Петра I — конспект', discipline: 'История России', semester: 1, type: 'docx', author: 'u-s2', desc: 'Административные, военные, экономические реформы.' },
  { title: 'Хронология XX века', discipline: 'История России', semester: 2, type: 'pdf', author: 'u-s6', desc: 'Таблица ключевых дат 1900–2000.' },
  { title: 'Нормы деловой переписки', discipline: 'Культура речи и деловое общение', semester: 1, type: 'pdf', author: 'u-t2', desc: 'Структура делового письма, речевые клише, типичные ошибки.' },
  { title: 'Орфоэпический минимум', discipline: 'Культура речи и деловое общение', semester: 1, type: 'txt', author: 'u-s4', desc: 'Список слов с ударениями для зачёта.' },
  { title: 'Описательная статистика — практикум', discipline: 'Статистика', semester: 2, type: 'pdf', author: 'u-t1', desc: 'Средние, медиана, мода, дисперсия. Задачи с ответами.' },
  { title: 'Индексы: решение задач', discipline: 'Статистика', semester: 3, type: 'docx', author: 'u-s3', desc: 'Индексы Ласпейреса и Пааше на примерах.' },
  { title: 'План счетов — шпаргалка', discipline: 'Бухгалтерский учёт', semester: 3, type: 'pdf', author: 'u-s1', desc: 'Основные счета и типовые проводки.' },
  { title: 'Бухгалтерский баланс: структура', discipline: 'Бухгалтерский учёт', semester: 3, type: 'pptx', author: 'u-t2', desc: 'Актив и пассив, разбор на примере.' },
  { title: 'Шаблон технического задания по ГОСТ 34', discipline: 'Основы проектной деятельности', semester: 1, type: 'docx', author: 'u-t1', desc: 'Структура ТЗ с пояснениями к каждому разделу.' },
  { title: 'Диаграмма Ганта: как построить', discipline: 'Основы проектной деятельности', semester: 1, type: 'pdf', author: 'u-s6', desc: 'Инструкция для Excel и онлайн-сервисов.' },
  { title: 'Реклама курсов (нарушение правил)', discipline: 'Микроэкономика', semester: 1, type: 'txt', author: 'u-s5', desc: 'Материал не относится к дисциплине.' },
];

const reviewTexts: Record<number, string[]> = {
  5: ['Очень помогло к экзамену, спасибо!', 'Отличный материал, всё по делу.', 'Лучший конспект по теме.', 'Понятно и структурировано.'],
  4: ['Хорошо, но есть пара опечаток.', 'Полезно, не хватает примеров.', 'В целом хорошо.'],
  3: ['Нормально, но кратко.', 'Средне, часть тем не раскрыта.'],
  2: ['Мало информации.', 'Оформление неудобное.'],
  1: ['Не соответствует названию.'],
};

function build(): { materials: Material[]; reviews: Review[] } {
  const r = rng(20261006);
  const materials: Material[] = [];
  const reviews: Review[] = [];
  const start = new Date('2025-09-05T10:00:00.000Z').getTime();
  const end = new Date('2026-12-05T10:00:00.000Z').getTime();
  const reviewers = seedUsers.filter((u) => u.role === 'student' || u.role === 'teacher');

  templates.forEach((t, i) => {
    const created = new Date(start + (end - start) * (i / templates.length) + r() * 5 * 86400000).toISOString();
    const id = `m-${String(i + 1).padStart(3, '0')}`;
    const violating = t.title.includes('нарушение');
    const safeName = t.title.replace(/[^\p{L}\p{N} ]/gu, '').trim().replace(/\s+/g, '_').slice(0, 40);
    materials.push({
      id,
      title: violating ? 'Реклама платных курсов' : t.title,
      discipline: t.discipline,
      semester: t.semester,
      description: t.desc,
      authorId: t.author,
      createdAt: created,
      updatedAt: created,
      fileName: `${safeName}.${t.type}`,
      fileType: t.type,
      fileSize: Math.round((0.2 + r() * 8) * 1024 * 1024),
      hasStoredFile: false,
      downloads: violating ? 3 : Math.round(5 + r() * 140),
      status: violating ? 'hidden' : 'published',
      hiddenReason: violating ? 'Материал не относится к учебной дисциплине (реклама)' : undefined,
    });
    if (violating) return;
    // Отзывы: 0–6 штук, смещены в сторону хороших оценок
    const quality = 2.6 + r() * 2.4;
    const n = Math.floor(r() * 7);
    const used = new Set<string>([t.author]);
    for (let k = 0; k < n; k++) {
      const reviewer = reviewers[Math.floor(r() * reviewers.length)];
      if (used.has(reviewer.id)) continue;
      used.add(reviewer.id);
      const rating = Math.max(1, Math.min(5, Math.round(quality + (r() - 0.5) * 2)));
      const texts = reviewTexts[rating];
      reviews.push({
        id: `r-${id}-${k}`,
        materialId: id,
        userId: reviewer.id,
        rating,
        text: texts[Math.floor(r() * texts.length)],
        createdAt: new Date(new Date(created).getTime() + (k + 1) * 2 * 86400000).toISOString(),
      });
    }
  });
  return { materials, reviews };
}

const built = build();
export const seedMaterials = built.materials;
export const seedReviews = built.reviews;
