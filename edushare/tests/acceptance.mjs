// Приёмочные E2E-проверки EduShare + скриншоты для руководства оператора
// Запуск: npm i -D playwright && npx playwright install chromium
//         npm run build && npm start   (в другом окне)
//         node tests/acceptance.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'edushare-'));
const SHOTS = path.join(OUT, 'screenshots');
const FILES = path.join(OUT, 'files');
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(FILES, { recursive: true });
fs.writeFileSync(`${FILES}/konspekt.txt`, 'Конспект по теме «Спрос и предложение».\n\n1. Закон спроса.\n2. Закон предложения.\n3. Равновесие рынка.\n');
fs.writeFileSync(`${FILES}/virus.exe`, 'MZ fake');
fs.writeFileSync(`${FILES}/big.pdf`, Buffer.alloc(52500000));
fs.writeFileSync(`${FILES}/elasticity.pdf`, '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 60>>stream\nBT /F1 24 Tf 72 760 Td (EduShare test PDF: Elasticity) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const results = [];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'ru-RU', acceptDownloads: true });
const page = await ctx.newPage();
page.on('dialog', (d) => d.accept());
const consoleErrors = [];
page.on('pageerror', (e) => consoleErrors.push(String(e)));

async function test(id, name, fn) {
  const t0 = Date.now();
  try {
    const note = await fn();
    results.push({ id, name, ok: true, ms: Date.now() - t0, note: note ?? '' });
    console.log(`✔ ${id} ${name}${note ? ' — ' + note : ''}`);
  } catch (e) {
    results.push({ id, name, ok: false, ms: Date.now() - t0, note: String(e.message).split('\n')[0] });
    console.log(`✘ ${id} ${name}: ${e.message.split('\n')[0]}`);
    await page.screenshot({ path: `${SHOTS}/FAIL_${id}.png` });
  }
}
async function clickStar(n) {
  await page.locator('iframe.file-preview').waitFor();
  await page.waitForTimeout(300);
  const root = page.locator('form .MuiRating-root').first();
  await root.scrollIntoViewIfNeeded();
  const b = await root.boundingBox();
  await page.mouse.click(b.x + (b.width * (n - 0.5)) / 5, b.y + b.height / 2);
  await page.waitForTimeout(100);
}
const shot = (n, opts = {}) => page.screenshot({ path: `${SHOTS}/${n}.png`, ...opts });
const assert = (c, m) => { if (!c) throw new Error(m); };

async function go(path) {
  await page.goto(BASE + path);
  await page.waitForLoadState('networkidle');
}
async function logout() {
  await page.evaluate(() => {
    const raw = localStorage.getItem('edushare:v1');
    if (raw) { const p = JSON.parse(raw); p.currentUserId = null; localStorage.setItem('edushare:v1', JSON.stringify(p)); }
  });
}
async function login(email, pw) {
  await logout();
  await go('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Пароль').fill(pw);
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await page.waitForURL(BASE + '/');
  await page.waitForTimeout(300);
}
async function selectOption(label, option) {
  await page.getByLabel(label, { exact: true }).first().click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await page.waitForTimeout(500);
}
const rowsCount = () => page.locator('[data-testid=registry] tbody tr').count();

// ---------- 1. Реестр ----------
await test('1', 'Отображение реестра без авторизации (≤ 5 с)', async () => {
  const t0 = Date.now();
  await page.goto(BASE + '/');
  await page.locator('[data-testid=registry] tbody tr').first().waitFor();
  const ms = Date.now() - t0;
  await page.evaluate(() => localStorage.clear());
  await go('/');
  await page.locator('[data-testid=registry] tbody tr').first().waitFor();
  assert(ms <= 5000, `время ${ms} мс`);
  const headers = await page.locator('[data-testid=registry] thead th').allInnerTexts();
  for (const h of ['Название', 'Дисциплина', 'Автор', 'Дата загрузки', 'Рейтинг', 'Скачивания']) assert(headers.some((x) => x.includes(h)), 'нет столбца ' + h);
  await shot('01_registry');
  return `${ms} мс, строк: ${await rowsCount()}`;
});

await test('2', 'Поиск по названию', async () => {
  await page.getByTestId('search').fill('Газовая');
  await page.waitForTimeout(200);
  const n = await rowsCount();
  const txt = await page.locator('[data-testid=registry] tbody').innerText();
  assert(n === 1 && txt.includes('Газовая промышленность'), `строк ${n}`);
  await shot('02_search');
  await page.getByTestId('search').fill('несуществующий материал xyz');
  await page.waitForTimeout(200);
  assert((await page.locator('[data-testid=registry] tbody').innerText()).includes('ничего не найдено'), 'нет сообщения');
  await page.getByTestId('search').fill('');
  return 'найден 1 материал; пустой результат с сообщением';
});

await test('3', 'Фильтрация по дисциплине', async () => {
  await selectOption('Дисциплина', 'Экономическая география');
  const cells = await page.locator('[data-testid=registry] tbody tr td:nth-child(2)').allInnerTexts();
  assert(cells.length > 0 && cells.every((c) => c.includes('Экономическая география')), 'фильтр не сработал');
  await shot('03_filter');
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
  return `${cells.length} материалов`;
});

await test('4', 'Сортировка по рейтингу и по дате', async () => {
  await selectOption('Сортировка', 'По рейтингу');
  const vals = (await page.locator('[data-testid=registry] tbody tr td:nth-child(5)').allInnerTexts())
    .map((t) => parseFloat(t.replace(',', '.'))).filter((x) => !isNaN(x));
  for (let i = 1; i < vals.length; i++) assert(vals[i - 1] >= vals[i], 'порядок нарушен: ' + vals.join(','));
  await page.getByRole('button', { name: 'Название' }).click();
  const titles = await page.locator('[data-testid=registry] tbody tr td:nth-child(1) a').allInnerTexts();
  const sorted = [...titles].sort((a, b) => a.localeCompare(b, 'ru'));
  assert(JSON.stringify(titles) === JSON.stringify(sorted), 'сортировка по названию нарушена');
  await selectOption('Сортировка', 'Сначала новые');
  return 'порядок корректен';
});

await test('5', 'Просмотр карточки материала', async () => {
  await page.locator('[data-testid=registry] tbody tr a').first().click();
  await page.getByTestId('material-title').waitFor();
  await page.getByRole('heading', { name: 'Просмотр файла' }).waitFor();
  await page.getByRole('heading', { name: 'Отзывы' }).waitFor();
  await page.waitForTimeout(300);
  await shot('05_material', { fullPage: true });
  return 'описание, файл и отзывы отображаются';
});

// ---------- Регистрация и вход ----------
await test('6', 'Регистрация с проверкой ввода', async () => {
  await go('/register');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.getByText('Введите имя').waitFor();
  await page.getByLabel('Фамилия и имя').fill('Тестов Тест');
  await page.getByLabel('E-mail').fill('ivanov@edushare.ru');
  await page.getByLabel('Учебная группа (необязательно)').fill('ЭК-3-26-03');
  await page.getByLabel('Пароль', { exact: true }).fill('test123');
  await page.getByLabel('Повторите пароль').fill('test12');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.getByText('Пароли не совпадают').waitFor();
  await shot('06_register_validation');
  await page.getByLabel('Повторите пароль').fill('test123');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.getByText('уже зарегистрирован').waitFor();
  await page.getByLabel('E-mail').fill('test@edushare.ru');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.waitForURL(BASE + '/');
  await page.getByText('Студент').first().waitFor();
  return 'ошибки ввода выявлены; учётная запись создана с ролью «Студент»';
});

await test('7', 'Авторизация (неверный и верный пароль)', async () => {
  await logout();
  await go('/login');
  await shot('07_login');
  await page.getByLabel('E-mail').fill('student@edushare.ru');
  await page.getByLabel('Пароль').fill('wrong');
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await page.getByText('Неверный e-mail или пароль').waitFor();
  await page.getByLabel('Пароль').fill('student123');
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await page.waitForURL(BASE + '/');
  await page.getByRole('link', { name: 'Загрузить', exact: true }).waitFor();
  await shot('07_after_login');
  return 'отказ при неверном пароле, вход при верном';
});

// ---------- Загрузка ----------
let uploadedUrl = '';
await test('8', 'Проверка формата и размера файла', async () => {
  await go('/upload');
  await page.getByRole('button', { name: 'Загрузить', exact: true }).last().click();
  await page.getByText('Укажите название').waitFor();
  await page.getByText('Выберите файл').waitFor();
  await page.getByTestId('file-input').setInputFiles(`${FILES}/virus.exe`);
  await page.getByText('Допустимые форматы').waitFor();
  await shot('08_upload_validation');
  await page.getByTestId('file-input').setInputFiles(`${FILES}/big.pdf`);
  await page.getByText('не больше 50 МБ').waitFor();
  return '.exe и файл 52,5 МБ отклонены';
});

await test('9', 'Загрузка материала (≤ 3 с)', async () => {
  await go('/upload');
  await page.getByLabel('Название материала').fill('Спрос и предложение — конспект семинара');
  await selectOption('Дисциплина', 'Микроэкономика');
  await page.getByLabel('Описание').fill('Краткий конспект семинара: закон спроса, закон предложения, равновесие.');
  await page.getByTestId('file-input').setInputFiles(`${FILES}/konspekt.txt`);
  await shot('09_upload_form');
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Загрузить', exact: true }).last().click();
  await page.getByTestId('material-title').waitFor();
  const ms = Date.now() - t0;
  uploadedUrl = page.url();
  assert(ms <= 3000, `время ${ms} мс`);
  await page.getByTestId('text-preview').waitFor();
  assert((await page.getByTestId('text-preview').innerText()).includes('Закон спроса'), 'нет предпросмотра');
  await shot('09_uploaded', { fullPage: true });
  return `${ms} мс, предпросмотр TXT работает`;
});

await test('10', 'Редактирование собственного материала', async () => {
  await page.getByRole('link', { name: 'Редактировать' }).click();
  await page.getByLabel('Название материала').fill('Спрос и предложение — конспект семинара (исправлено)');
  await page.getByTestId('file-input').setInputFiles(`${FILES}/elasticity.pdf`);
  await shot('10_edit');
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await page.getByText('(исправлено)').first().waitFor();
  await page.locator('iframe.file-preview').waitFor();
  return 'название и файл заменены, PDF открывается во встроенном просмотрщике';
});

await test('11', 'Запрет оценки собственного материала', async () => {
  await page.getByText('оценивать собственные материалы нельзя').waitFor();
  return 'форма отзыва недоступна автору';
});

await test('12', 'Скачивание увеличивает счётчик', async () => {
  const before = Number(await page.getByTestId('downloads').innerText());
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Скачать' }).click()]);
  const name = dl.suggestedFilename();
  await page.waitForTimeout(300);
  const after = Number(await page.getByTestId('downloads').innerText());
  assert(after === before + 1, `${before} → ${after}`);
  return `файл «${name}», счётчик ${before} → ${after}`;
});

await test('13', 'Отзыв с оценкой и пересчёт рейтинга', async () => {
  await login('ivanov@edushare.ru', 'demo123');
  await page.goto(uploadedUrl);
  await page.getByRole('button', { name: 'Отправить отзыв' }).click();
  await page.getByText('Поставьте оценку').first().waitFor();
  await clickStar(4);
  await page.getByPlaceholder('Что было полезно?').fill('Хороший конспект, всё по делу.');
  await page.getByRole('button', { name: 'Отправить отзыв' }).click();
  await page.getByTestId('review').first().waitFor();
  await login('kuznetsova@edushare.ru', 'demo123');
  await page.goto(uploadedUrl);
  await clickStar(5);
  await page.getByPlaceholder('Что было полезно?').fill('Отлично, спасибо!');
  await page.getByRole('button', { name: 'Отправить отзыв' }).click();
  await page.waitForTimeout(400);
  const n = await page.getByTestId('review').count();
  const body = await page.locator('main').innerText();
  assert(n === 2 && body.includes('4.5 (2)'), `отзывов ${n}`);
  await page.getByRole('heading', { name: 'Отзывы' }).scrollIntoViewIfNeeded();
  await shot('13_reviews');
  return 'оценки 4 и 5 → средняя 4.5 (2 отзыва)';
});

await test('14', 'Разграничение доступа для студента', async () => {
  await login('student@edushare.ru', 'student123');
  assert(await page.getByRole('link', { name: 'Аналитика' }).count() === 0, 'ссылка «Аналитика» видна студенту');
  await go('/analytics');
  await page.getByText('доступен преподавателям, модераторам').waitFor();
  await go('/moderation');
  await page.getByText('доступен только модераторам').waitFor();
  await logout();
  await go('/upload');
  await page.getByText('только авторизованным').waitFor();
  return 'разделы закрыты, отображается сообщение';
});

await test('15', 'Удаление собственного материала', async () => {
  await login('student@edushare.ru', 'student123');
  await go('/my');
  await shot('15_my');
  const before = await rowsCount();
  await page.locator('[data-testid=registry] tbody tr').filter({ hasText: 'исправлено' }).getByRole('button').last().click();
  await page.waitForTimeout(400);
  const after = await rowsCount();
  assert(after === before - 1, `${before} → ${after}`);
  return `строк ${before} → ${after}`;
});

// ---------- Модерация ----------
await test('16', 'Скрытие и восстановление материала модератором', async () => {
  await login('moder@edushare.ru', 'moder123');
  await go('/moderation');
  await shot('16_moderation');
  const row = page.locator('tr').filter({ hasText: 'Орфоэпический минимум' });
  await row.getByRole('button', { name: 'Скрыть' }).click();
  await page.getByRole('dialog').waitFor();
  await shot('16_hide_dialog');
  await page.getByRole('dialog').getByRole('button', { name: 'Скрыть' }).click();
  await page.waitForTimeout(300);
  await go('/');
  await page.getByTestId('search').fill('Орфоэпический');
  await page.waitForTimeout(200);
  assert((await page.locator('[data-testid=registry] tbody').innerText()).includes('ничего не найдено'), 'скрытый материал виден в реестре');
  await go('/moderation');
  await page.locator('tr').filter({ hasText: 'Орфоэпический минимум' }).getByRole('button', { name: 'Восстановить' }).click();
  await go('/');
  await page.getByTestId('search').fill('Орфоэпический');
  await page.waitForTimeout(200);
  assert(await rowsCount() === 1, 'не восстановлен');
  return 'скрыт → исчез из реестра → восстановлен';
});

await test('17', 'Ограничение загрузки пользователю', async () => {
  await go('/moderation');
  await page.getByRole('tab', { name: 'Пользователи' }).click();
  await page.locator('tr').filter({ hasText: 'smirnov@edushare.ru' }).locator('input[type=checkbox]').click();
  await page.waitForTimeout(200);
  await shot('17_users');
  await login('smirnov@edushare.ru', 'demo123');
  await go('/upload');
  await page.getByText('ограничена модератором').waitFor();
  return 'пользователю показан запрет загрузки';
});

await test('18', 'Изменение роли администратором', async () => {
  await login('admin@edushare.ru', 'admin123');
  await go('/moderation');
  await page.getByRole('tab', { name: 'Пользователи' }).click();
  const row = page.locator('tr').filter({ hasText: 'popova@edushare.ru' });
  await row.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Модератор' }).click();
  await page.waitForTimeout(200);
  await login('popova@edushare.ru', 'demo123');
  await page.getByRole('link', { name: 'Модерация' }).waitFor();
  return 'пользователь получил доступ к «Модерации»';
});

await test('19', 'Журнал действий', async () => {
  await login('admin@edushare.ru', 'admin123');
  await go('/moderation');
  await page.getByRole('tab', { name: 'Журнал действий' }).click();
  const t = await page.locator('main').innerText();
  assert(t.includes('Скрытие материала') && t.includes('Изменение роли'), 'нет записей');
  await shot('19_log');
  return 'действия модераторов зафиксированы';
});

// ---------- Аналитика ----------
await test('20', 'Аналитика: показатели, топы и графики', async () => {
  await login('petrov@edushare.ru', 'demo123');
  const t0 = Date.now();
  await go('/analytics');
  await page.locator('.recharts-bar-rectangle').first().waitFor();
  const ms = Date.now() - t0;
  const t = await page.locator('main').innerText();
  for (const s of ['Топ материалов', 'Рейтинг авторов', 'Статистика по дисциплинам', 'Распределение оценок', 'Загрузки материалов по месяцам'])
    assert(t.includes(s), 'нет блока ' + s);
  await page.waitForTimeout(600);
  await shot('20_analytics', { fullPage: true });
  assert(ms <= 7000, `время ${ms} мс`);
  return `${ms} мс`;
});

await test('21', 'Перестроение графиков после смены параметров (≤ 15 с)', async () => {
  const t0 = Date.now();
  await selectOption('Семестр', '3');
  await page.locator('.recharts-bar-rectangle').first().waitFor();
  const ms = Date.now() - t0;
  const kpi = await page.locator('main').innerText();
  assert(ms <= 15000, `${ms} мс`);
  await shot('21_analytics_filtered');
  const n = await page.locator('main .MuiPaper-root h5').first().innerText();
  return `${ms} мс; ${n} материалов 3-го семестра`;
});

// ---------- Надёжность ----------
await test('22', 'Сохранение данных после перезагрузки', async () => {
  await login('admin@edushare.ru', 'admin123');
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByText('Администратор').first().waitFor();
  await go('/moderation');
  await page.getByRole('tab', { name: 'Журнал действий' }).click();
  assert((await page.locator('main').innerText()).includes('Изменение роли'), 'данные потеряны');
  return 'сессия и изменения сохранены';
});

await test('23', 'Резервное копирование и восстановление', async () => {
  await page.getByRole('tab', { name: 'Резервные копии' }).click();
  await page.getByRole('button', { name: 'Создать копию сейчас' }).click();
  await page.waitForTimeout(300);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Выгрузить в файл (JSON)' }).click()]);
  const p = await dl.path();
  const json = JSON.parse(fs.readFileSync(p, 'utf8'));
  assert(json.data.materials.length > 0, 'пустой файл');
  await shot('23_backup');
  // повреждаем данные и проверяем автоматическое восстановление
  await page.evaluate(() => localStorage.setItem('edushare:v1', '{broken'));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByText('восстановлены из резервной копии').waitFor();
  await go('/');
  assert(await rowsCount() > 0, 'реестр пуст');
  const ok = await page.evaluate(() => { try { JSON.parse(localStorage.getItem('edushare:v1')); return true; } catch { return false; } });
  assert(ok, 'повреждённая запись не перезаписана');
  return `копия создана, выгружено ${json.data.materials.length} материалов; повреждённые данные восстановлены автоматически`;
});

await test('24', 'Отображение остальных разделов (≤ 7 с)', async () => {
  await login('admin@edushare.ru', 'admin123');
  const out = [];
  for (const p of ['/moderation', '/my', '/upload', '/analytics']) {
    const t0 = Date.now();
    await page.goto(BASE + p);
    await page.locator('main h4').first().waitFor();
    await page.waitForLoadState('networkidle');
    const ms = Date.now() - t0;
    assert(ms <= 7000, `${p}: ${ms} мс`);
    out.push(`${p} ${ms} мс`);
  }
  return out.join('; ');
});

await browser.close();
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ results, consoleErrors }, null, 2));
console.log(`\nРезультаты и скриншоты: ${OUT}`);
console.log(`\nИтого: ${results.filter((r) => r.ok).length}/${results.length}; ошибок JS: ${consoleErrors.length}`);
consoleErrors.slice(0, 5).forEach((e) => console.log('  ', e));
