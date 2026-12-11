'use client';

import { useEffect, useState } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import type { Material } from '@/lib/types';
import { getMaterialFile } from '@/store/thunks';

/** Просмотр файла прямо на странице: PDF — встроенным просмотрщиком, TXT — текстом. */
export default function FilePreview({ material }: { material: Material }) {
  const [state, setState] = useState<{ url?: string; text?: string; loading: boolean; error?: string }>({ loading: true });

  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    setState({ loading: true });
    getMaterialFile(material)
      .then(async ({ blob }) => {
        if (cancelled) return;
        if (blob.type.startsWith('text/')) {
          const text = await blob.text();
          if (!cancelled) setState({ loading: false, text: text.slice(0, 20000) });
        } else if (blob.type === 'application/pdf') {
          url = URL.createObjectURL(blob);
          setState({ loading: false, url });
        } else {
          setState({ loading: false });
        }
      })
      .catch(() => !cancelled && setState({ loading: false, error: 'Не удалось открыть файл' }));
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [material.id, material.updatedAt, material.hasStoredFile]);

  if (state.loading) return <Box sx={{ py: 4, textAlign: 'center' }}><CircularProgress size={28} /></Box>;
  if (state.error) return <Typography color="error">{state.error}</Typography>;
  if (state.url) return <iframe className="file-preview" src={state.url} title="Просмотр файла" />;
  if (state.text !== undefined) return <div className="file-preview file-preview--text" data-testid="text-preview">{state.text}</div>;
  return (
    <Typography className="muted">
      Предпросмотр файлов формата {material.fileType.toUpperCase()} в браузере не поддерживается — скачайте файл.
    </Typography>
  );
}
