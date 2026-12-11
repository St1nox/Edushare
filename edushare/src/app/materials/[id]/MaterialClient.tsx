'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Paper, Typography, Box, Button, Chip, Alert, Stack, Rating, CircularProgress, Breadcrumbs } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useAppDispatch, useAppSelector, selectAllStats, selectCurrentUser } from '@/store';
import { downloadMaterial, removeMaterial } from '@/store/thunks';
import { dataActions } from '@/store/dataSlice';
import { appActions } from '@/store/appSlice';
import { can } from '@/lib/permissions';
import { formatDate, formatSize } from '@/lib/utils';
import FileTypeChip from '@/components/FileTypeChip';
import FilePreview from '@/components/FilePreview';
import Reviews from '@/components/Reviews';
import HideDialog from '@/components/HideDialog';

export default function MaterialClient() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const hydrated = useAppSelector((s) => s.app.hydrated);
  const user = useAppSelector(selectCurrentUser);
  const m = useAppSelector(selectAllStats).find((x) => x.id === id);
  const [hideOpen, setHideOpen] = useState(false);

  if (!hydrated) return <Box sx={{ textAlign: 'center', py: 8 }}><CircularProgress /></Box>;
  if (!m) return <Alert severity="error" action={<Button component={Link} href="/">К реестру</Button>}>Материал не найден или удалён.</Alert>;
  if (m.status === 'hidden' && !can.viewHidden(user, m)) {
    return <Alert severity="warning">Материал скрыт модератором и недоступен для просмотра.</Alert>;
  }

  const onDelete = async () => {
    if (!confirm(`Удалить материал «${m.title}»? Действие необратимо.`)) return;
    try { await dispatch(removeMaterial(m.id)); router.push('/'); }
    catch (e) { dispatch(appActions.notify((e as Error).message, 'error')); }
  };

  return (
    <>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link href="/">Реестр</Link>
        <Typography color="text.primary">{m.discipline}</Typography>
      </Breadcrumbs>

      {m.status === 'hidden' && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Материал скрыт модератором. Причина: {m.hiddenReason}. Другие пользователи его не видят.
        </Alert>
      )}

      <Paper sx={{ p: { xs: 2, md: 4 }, mb: 3 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <FileTypeChip type={m.fileType} />
          <Chip label={m.discipline} size="small" />
          <Chip label={`${m.semester} семестр`} size="small" variant="outlined" />
          {m.official && <Chip label="Материал преподавателя" size="small" color="primary" />}
        </Stack>
        <Typography variant="h4" gutterBottom data-testid="material-title">{m.title}</Typography>
        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center', mb: 2 }} className="muted">
          <span>Автор: <b>{m.authorName}</b></span>
          <span>Загружен: {formatDate(m.createdAt)}</span>
          {m.updatedAt !== m.createdAt && <span>Изменён: {formatDate(m.updatedAt)}</span>}
          <span>Скачиваний: <b data-testid="downloads">{m.downloads}</b></span>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Rating value={m.avgRating ?? 0} precision={0.1} readOnly size="small" />
            <span>{m.avgRating !== null ? `${m.avgRating.toFixed(1)} (${m.reviewCount})` : 'нет оценок'}</span>
          </Box>
        </Box>
        {m.description && <Typography sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>{m.description}</Typography>}
        <Typography variant="body2" className="muted" sx={{ mb: 2 }}>
          Файл: {m.fileName} · {formatSize(m.fileSize)}
        </Typography>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          <Button variant="contained" startIcon={<DownloadIcon />} onClick={() => dispatch(downloadMaterial(m))}>
            Скачать
          </Button>
          {can.editMaterial(user, m) && (
            <Button variant="outlined" startIcon={<EditIcon />} component={Link} href={`/materials/${m.id}/edit`}>Редактировать</Button>
          )}
          {can.moderate(user) && m.status === 'published' && (
            <Button variant="outlined" color="warning" startIcon={<VisibilityOffIcon />} onClick={() => setHideOpen(true)}>Скрыть</Button>
          )}
          {can.moderate(user) && m.status === 'hidden' && (
            <Button variant="outlined" color="success" startIcon={<VisibilityIcon />}
              onClick={() => { dispatch(dataActions.setMaterialStatus({ id: m.id, hidden: false, by: user!.id })); dispatch(appActions.notify('Материал восстановлен', 'info')); }}>
              Восстановить
            </Button>
          )}
          {can.deleteMaterial(user, m) && (
            <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={onDelete}>Удалить</Button>
          )}
        </Stack>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Просмотр файла</Typography>
        <FilePreview material={m} />
      </Paper>

      <Reviews material={m} />

      <HideDialog open={hideOpen} onClose={() => setHideOpen(false)} onConfirm={(reason) => {
        dispatch(dataActions.setMaterialStatus({ id: m.id, hidden: true, reason, by: user!.id }));
        dispatch(appActions.notify('Материал скрыт', 'info'));
        setHideOpen(false);
      }} />
    </>
  );
}
