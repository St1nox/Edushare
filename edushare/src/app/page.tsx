'use client';

import Link from 'next/link';
import { Box, Button, Paper, Typography } from '@mui/material';
import UploadIcon from '@mui/icons-material/CloudUpload';
import { useAppSelector, selectPublishedStats, selectCurrentUser } from '@/store';
import MaterialRegistry from '@/components/MaterialRegistry';

export default function HomePage() {
  const items = useAppSelector(selectPublishedStats);
  const user = useAppSelector(selectCurrentUser);
  const totalDownloads = items.reduce((a, m) => a + m.downloads, 0);
  const disciplines = new Set(items.map((m) => m.discipline)).size;

  return (
    <>
      <div className="page-title">
        <Box>
          <Typography variant="h4">Реестр учебных материалов</Typography>
          <Typography className="muted">Конспекты, презентации и методички студентов и преподавателей</Typography>
        </Box>
        <Button variant="contained" startIcon={<UploadIcon />} component={Link} href={user ? '/upload' : '/login'}>
          Загрузить материал
        </Button>
      </div>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>
        {[
          { label: 'материалов', value: items.length },
          { label: 'дисциплин', value: disciplines },
          { label: 'скачиваний', value: totalDownloads },
        ].map((s) => (
          <Paper key={s.label} sx={{ p: 2 }}>
            <Typography variant="h5" color="primary">{s.value}</Typography>
            <Typography className="muted">{s.label}</Typography>
          </Paper>
        ))}
      </Box>
      <MaterialRegistry items={items} />
    </>
  );
}
