'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { useAppSelector, selectCurrentUser } from '@/store';
import type { PublicUser } from '@/lib/types';

/** Ограничивает доступ к разделу в соответствии с ролевой моделью (п. 4.1.2 ТЗ) */
export default function Guard({ allow, children, deniedText }: {
  allow: (u: PublicUser | null) => boolean;
  children: ReactNode;
  deniedText?: string;
}) {
  const hydrated = useAppSelector((s) => s.app.hydrated);
  const user = useAppSelector(selectCurrentUser);

  if (!hydrated) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  }
  if (!user) {
    return (
      <Alert severity="info" action={<Button component={Link} href="/login" color="inherit">Войти</Button>}>
        Раздел доступен только авторизованным пользователям.
      </Alert>
    );
  }
  if (!allow(user)) {
    return <Alert severity="warning">{deniedText ?? 'У вас нет прав доступа к этому разделу.'}</Alert>;
  }
  return <>{children}</>;
}
