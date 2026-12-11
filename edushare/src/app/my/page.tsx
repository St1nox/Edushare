'use client';

import Link from 'next/link';
import { Typography, Button, IconButton, Tooltip, Stack, Alert } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadIcon from '@mui/icons-material/CloudUpload';
import Guard from '@/components/Guard';
import MaterialRegistry from '@/components/MaterialRegistry';
import { useAppDispatch, useAppSelector, selectAllStats, selectCurrentUser } from '@/store';
import { removeMaterial } from '@/store/thunks';
import { appActions } from '@/store/appSlice';

export default function MyPage() {
  const user = useAppSelector(selectCurrentUser);
  const items = useAppSelector(selectAllStats).filter((m) => m.authorId === user?.id);
  const dispatch = useAppDispatch();

  return (
    <>
      <div className="page-title">
        <Typography variant="h4">Мои материалы</Typography>
        <Button variant="contained" startIcon={<UploadIcon />} component={Link} href="/upload">Загрузить</Button>
      </div>
      <Guard allow={(u) => !!u}>
        {user?.uploadBlocked && <Alert severity="warning" sx={{ mb: 2 }}>Загрузка новых материалов для вас ограничена модератором.</Alert>}
        <MaterialRegistry items={items} emptyText="Вы ещё не загрузили ни одного материала"
          extraColumn={{
            title: 'Действия',
            render: (m) => (
              <Stack direction="row">
                <Tooltip title="Редактировать">
                  <IconButton component={Link} href={`/materials/${m.id}/edit`} size="small"><EditIcon fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title="Удалить">
                  <IconButton size="small" color="error" onClick={async () => {
                    if (!confirm(`Удалить материал «${m.title}»?`)) return;
                    try { await dispatch(removeMaterial(m.id)); }
                    catch (e) { dispatch(appActions.notify((e as Error).message, 'error')); }
                  }}><DeleteIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Stack>
            ),
          }} />
      </Guard>
    </>
  );
}
