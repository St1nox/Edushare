'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Typography, Tabs, Tab, Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer, Chip, Button,
  Stack, TextField, MenuItem, Switch, Tooltip, Box, Badge,
} from '@mui/material';
import Guard from '@/components/Guard';
import HideDialog from '@/components/HideDialog';
import BackupPanel from '@/components/BackupPanel';
import { useAppDispatch, useAppSelector, selectAllStats, selectCurrentUser, selectPublicUsers } from '@/store';
import { dataActions } from '@/store/dataSlice';
import { appActions } from '@/store/appSlice';
import { removeMaterial } from '@/store/thunks';
import { can } from '@/lib/permissions';
import { ROLE_LABELS } from '@/lib/constants';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { Role } from '@/lib/types';
import FileTypeChip from '@/components/FileTypeChip';

export default function ModerationPage() {
  return (
    <>
      <div className="page-title"><Typography variant="h4">Модерация</Typography></div>
      <Guard allow={can.moderate} deniedText="Раздел «Модерация» доступен только модераторам и администраторам.">
        <ModerationContent />
      </Guard>
    </>
  );
}

function ModerationContent() {
  const user = useAppSelector(selectCurrentUser)!;
  const [tab, setTab] = useState(0);
  const hiddenCount = useAppSelector((s) => s.data.materials.filter((m) => m.status === 'hidden').length);

  return (
    <>
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={<Badge color="warning" badgeContent={hiddenCount} sx={{ pr: 1.5 }}>Материалы</Badge>} />
        <Tab label="Пользователи" />
        <Tab label="Журнал действий" />
        {can.manageBackups(user) && <Tab label="Резервные копии" />}
      </Tabs>
      {tab === 0 && <MaterialsTab />}
      {tab === 1 && <UsersTab />}
      {tab === 2 && <LogTab />}
      {tab === 3 && can.manageBackups(user) && <BackupPanel />}
    </>
  );
}

function MaterialsTab() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser)!;
  const all = useAppSelector(selectAllStats);
  const [status, setStatus] = useState<'all' | 'published' | 'hidden'>('all');
  const [q, setQ] = useState('');
  const [hideId, setHideId] = useState<string | null>(null);

  const items = useMemo(() => all
    .filter((m) => status === 'all' || m.status === status)
    .filter((m) => !q || `${m.title} ${m.authorName}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.status === 'hidden' ? -1 : 0) - (b.status === 'hidden' ? -1 : 0) || b.createdAt.localeCompare(a.createdAt)),
  [all, status, q]);

  return (
    <Paper>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }}>
        <TextField size="small" label="Поиск" value={q} onChange={(e) => setQ(e.target.value)} sx={{ flex: 1 }} />
        <TextField select size="small" label="Статус" value={status} sx={{ minWidth: 200 }}
          onChange={(e) => setStatus(e.target.value as typeof status)}>
          <MenuItem value="all">Все</MenuItem>
          <MenuItem value="published">Опубликованные</MenuItem>
          <MenuItem value="hidden">Скрытые</MenuItem>
        </TextField>
      </Stack>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Материал</TableCell>
              <TableCell>Автор</TableCell>
              <TableCell>Дата</TableCell>
              <TableCell>Статус</TableCell>
              <TableCell align="right">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((m) => (
              <TableRow key={m.id} hover>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <FileTypeChip type={m.fileType} />
                    <Link href={`/materials/${m.id}`}>{m.title}</Link>
                  </Stack>
                  <Typography variant="caption" className="muted">{m.discipline}</Typography>
                </TableCell>
                <TableCell>{m.authorName}</TableCell>
                <TableCell>{formatDate(m.createdAt)}</TableCell>
                <TableCell>
                  {m.status === 'published'
                    ? <Chip size="small" color="success" label="Опубликован" />
                    : <Tooltip title={m.hiddenReason ?? ''}><Chip size="small" color="warning" label="Скрыт" /></Tooltip>}
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    {m.status === 'published' ? (
                      <Button size="small" color="warning" onClick={() => setHideId(m.id)}>Скрыть</Button>
                    ) : (
                      <Button size="small" color="success" onClick={() => {
                        dispatch(dataActions.setMaterialStatus({ id: m.id, hidden: false, by: user.id }));
                        dispatch(appActions.notify('Материал восстановлен'));
                      }}>Восстановить</Button>
                    )}
                    <Button size="small" color="error" onClick={async () => {
                      if (!confirm(`Удалить материал «${m.title}» без возможности восстановления?`)) return;
                      await dispatch(removeMaterial(m.id));
                    }}>Удалить</Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }} className="muted">Нет материалов</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <HideDialog open={!!hideId} onClose={() => setHideId(null)} onConfirm={(reason) => {
        dispatch(dataActions.setMaterialStatus({ id: hideId!, hidden: true, reason, by: user.id }));
        dispatch(appActions.notify('Материал скрыт', 'info'));
        setHideId(null);
      }} />
    </Paper>
  );
}

function UsersTab() {
  const dispatch = useAppDispatch();
  const me = useAppSelector(selectCurrentUser)!;
  const users = useAppSelector(selectPublicUsers);
  const materials = useAppSelector((s) => s.data.materials);
  const isAdmin = can.manageRoles(me);

  return (
    <Paper>
      {!isAdmin && (
        <Box sx={{ p: 2 }}>
          <Typography variant="body2" className="muted">Изменять роли может только администратор. Модератор может ограничивать загрузку.</Typography>
        </Box>
      )}
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Пользователь</TableCell>
              <TableCell>Группа</TableCell>
              <TableCell>Материалов</TableCell>
              <TableCell>Роль</TableCell>
              <TableCell>Загрузка разрешена</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => {
              const self = u.id === me.id;
              return (
                <TableRow key={u.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>{u.name}{self && ' (вы)'}</Typography>
                    <Typography variant="caption" className="muted">{u.email}</Typography>
                  </TableCell>
                  <TableCell>{u.group ?? '—'}</TableCell>
                  <TableCell>{materials.filter((m) => m.authorId === u.id).length}</TableCell>
                  <TableCell>
                    {isAdmin && !self ? (
                      <TextField select size="small" value={u.role} sx={{ minWidth: 170 }}
                        onChange={(e) => {
                          dispatch(dataActions.setUserRole({ id: u.id, role: e.target.value as Role, by: me.id }));
                          dispatch(appActions.notify(`Роль пользователя ${u.name} изменена`));
                        }}>
                        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <MenuItem key={r} value={r}>{ROLE_LABELS[r]}</MenuItem>)}
                      </TextField>
                    ) : <Chip size="small" label={ROLE_LABELS[u.role]} />}
                  </TableCell>
                  <TableCell>
                    <Switch checked={!u.uploadBlocked}
                      disabled={self || (u.role === 'admin' && !isAdmin)}
                      onChange={(e) => {
                        dispatch(dataActions.setUploadBlocked({ id: u.id, blocked: !e.target.checked, by: me.id }));
                        dispatch(appActions.notify(e.target.checked ? 'Загрузка разрешена' : 'Загрузка ограничена', 'info'));
                      }} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

function LogTab() {
  const log = useAppSelector((s) => s.data.log);
  const users = useAppSelector(selectPublicUsers);
  return (
    <Paper>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Время</TableCell>
              <TableCell>Пользователь</TableCell>
              <TableCell>Действие</TableCell>
              <TableCell>Подробности</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {log.map((l) => (
              <TableRow key={l.id}>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(l.at)}</TableCell>
                <TableCell>{users.find((u) => u.id === l.userId)?.name ?? '—'}</TableCell>
                <TableCell>{l.action}</TableCell>
                <TableCell>{l.details}</TableCell>
              </TableRow>
            ))}
            {log.length === 0 && (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }} className="muted">Журнал пуст</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
