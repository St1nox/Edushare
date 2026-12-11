'use client';

import { Alert, Button, Stack } from '@mui/material';

/** Сохранение работоспособности при сбоях интерфейса (п. 4.2.1 ТЗ) */
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <Stack spacing={2} sx={{ maxWidth: 640, mx: 'auto', mt: 4 }}>
      <Alert severity="error">
        Произошла ошибка при отображении страницы: {error.message || 'неизвестная ошибка'}. Данные не потеряны.
      </Alert>
      <Stack direction="row" spacing={2}>
        <Button variant="contained" onClick={reset}>Повторить</Button>
        <Button href="/">На главную</Button>
      </Stack>
    </Stack>
  );
}
