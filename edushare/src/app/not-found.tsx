import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '64px 0' }}>
      <h1>404</h1>
      <p>Страница не найдена.</p>
      <Link href="/">Вернуться к реестру материалов</Link>
    </div>
  );
}
