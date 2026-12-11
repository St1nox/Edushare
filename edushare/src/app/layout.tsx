import type { Metadata } from 'next';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import Providers from './providers';
import Header from '@/components/Header';
import Notifier from '@/components/Notifier';
import './globals.scss';

export const metadata: Metadata = {
  title: 'EduShare — обмен учебными материалами',
  description: 'Платформа для обмена, поиска, оценки и модерации учебных материалов',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <Header />
            <main className="page">{children}</main>
            <footer className="footer">EduShare · платформа обмена учебными материалами · демо-версия на тестовых данных</footer>
            <Notifier />
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
