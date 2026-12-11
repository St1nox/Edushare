'use client';

import { useRef, useState } from 'react';
import { Paper, Typography, Button, Stack, Table, TableBody, TableRow, TableCell, TableHead, Alert, Divider } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SaveIcon from '@mui/icons-material/Save';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useAppDispatch, useAppSelector, selectCurrentUser } from '@/store';
import { dataActions, initialData, type DataState } from '@/store/dataSlice';
import { appActions } from '@/store/appSlice';
import { createBackup, isValidData, loadBackups } from '@/store/persistence';
import { fileStore } from '@/lib/fileStore';
import { formatDateTime } from '@/lib/utils';

/** Резервное копирование и восстановление данных (п. 4.2.1 ТЗ) */
export default function BackupPanel() {
  const dispatch = useAppDispatch();
  const data = useAppSelector((s) => s.data);
  const me = useAppSelector(selectCurrentUser)!;
  const [backups, setBackups] = useState(loadBackups);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const restore = (d: DataState, label: string) => {
    // Текущий администратор должен остаться в системе после восстановления
    const restored = d.users.some((u) => u.id === me.id) ? d : { ...d, users: [...d.users, data.users.find((u) => u.id === me.id)!] };
    dispatch(dataActions.replaceAll(restored));
    dispatch(dataActions.addLogEntry({ by: me.id, action: 'Восстановление данных', details: label }));
    dispatch(appActions.notify('Данные восстановлены'));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ app: 'EduShare', exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `edushare-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const importJson = async (file: File) => {
    setError(null);
    try {
      const parsed = JSON.parse(await file.text());
      const d = parsed?.data ?? parsed;
      if (!isValidData(d)) throw new Error('Файл не является резервной копией EduShare');
      if (!Array.isArray(d.log)) d.log = [];
      if (!confirm('Заменить текущие данные данными из файла?')) return;
      restore(d, `Импорт из файла ${file.name}`);
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Файл повреждён или имеет неверный формат' : (e as Error).message);
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>Резервное копирование</Typography>
      <Typography variant="body2" className="muted" sx={{ mb: 2 }}>
        Резервная копия создаётся автоматически при запуске приложения (не чаще раза в час, хранятся 5 последних).
        Копию можно также создать вручную или выгрузить в файл.
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
        <Button variant="contained" startIcon={<SaveIcon />} onClick={() => {
          if (createBackup(data, true)) { setBackups(loadBackups()); dispatch(appActions.notify('Резервная копия создана')); }
          else dispatch(appActions.notify('Не удалось создать копию: хранилище переполнено', 'error'));
        }}>Создать копию сейчас</Button>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportJson}>Выгрузить в файл (JSON)</Button>
        <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => inputRef.current?.click()}>Загрузить из файла</Button>
        <input ref={inputRef} type="file" accept=".json,application/json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
      </Stack>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Дата создания</TableCell>
            <TableCell>Пользователей</TableCell>
            <TableCell>Материалов</TableCell>
            <TableCell>Отзывов</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {backups.map((b) => (
            <TableRow key={b.at}>
              <TableCell>{formatDateTime(b.at)}</TableCell>
              <TableCell>{b.data.users.length}</TableCell>
              <TableCell>{b.data.materials.length}</TableCell>
              <TableCell>{b.data.reviews.length}</TableCell>
              <TableCell align="right">
                <Button size="small" onClick={() => {
                  if (confirm(`Восстановить данные на ${formatDateTime(b.at)}?`)) restore(b.data, `Копия от ${formatDateTime(b.at)}`);
                }}>Восстановить</Button>
              </TableCell>
            </TableRow>
          ))}
          {backups.length === 0 && <TableRow><TableCell colSpan={5} className="muted">Копий пока нет</TableCell></TableRow>}
        </TableBody>
      </Table>

      <Divider sx={{ my: 3 }} />
      <Typography variant="subtitle1" fontWeight={600}>Сброс демо-данных</Typography>
      <Typography variant="body2" className="muted" sx={{ mb: 1 }}>Возвращает систему к исходному набору тестовых данных. Загруженные файлы удаляются.</Typography>
      <Button color="error" variant="outlined" startIcon={<RestartAltIcon />} onClick={async () => {
        if (!confirm('Сбросить все данные к исходным тестовым? Текущие данные будут сохранены в резервную копию.')) return;
        createBackup(data, true);
        await fileStore.clear().catch(() => undefined);
        restore(initialData(), 'Сброс к демо-данным');
        setBackups(loadBackups());
      }}>Сбросить к исходным данным</Button>
    </Paper>
  );
}
