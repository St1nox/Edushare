'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TablePagination,
  TextField, MenuItem, Box, Rating, Typography, InputAdornment, Chip, Button, Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VerifiedIcon from '@mui/icons-material/Verified';
import type { MaterialWithStats } from '@/lib/types';
import { DISCIPLINES, SEMESTERS, FILE_TYPES } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import FileTypeChip from './FileTypeChip';

type SortKey = 'title' | 'discipline' | 'authorName' | 'createdAt' | 'avgRating' | 'downloads';

const SORT_LABELS: Record<SortKey, string> = {
  title: 'Название', discipline: 'Дисциплина', authorName: 'Автор', createdAt: 'Дата загрузки',
  avgRating: 'Рейтинг', downloads: 'Скачивания',
};

function compare(a: MaterialWithStats, b: MaterialWithStats, key: SortKey): number {
  switch (key) {
    case 'avgRating': return (a.avgRating ?? -1) - (b.avgRating ?? -1) || a.reviewCount - b.reviewCount;
    case 'downloads': return a.downloads - b.downloads;
    case 'createdAt': return a.createdAt.localeCompare(b.createdAt);
    default: return a[key].localeCompare(b[key], 'ru');
  }
}

export default function MaterialRegistry({ items, emptyText, extraColumn }: {
  items: MaterialWithStats[];
  emptyText?: string;
  extraColumn?: { title: string; render: (m: MaterialWithStats) => React.ReactNode };
}) {
  const [query, setQuery] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [semester, setSemester] = useState('');
  const [fileType, setFileType] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const res = items.filter((m) =>
      (!q || m.title.toLowerCase().includes(q) || m.authorName.toLowerCase().includes(q)
        || m.discipline.toLowerCase().includes(q) || m.description.toLowerCase().includes(q))
      && (!discipline || m.discipline === discipline)
      && (!semester || m.semester === Number(semester))
      && (!fileType || m.fileType === fileType));
    res.sort((a, b) => compare(a, b, sortKey) * (dir === 'asc' ? 1 : -1));
    return res;
  }, [items, query, discipline, semester, fileType, sortKey, dir]);

  const pageItems = filtered.slice(page * perPage, page * perPage + perPage);
  const hasFilters = query || discipline || semester || fileType;

  const onSort = (k: SortKey) => {
    if (k === sortKey) setDir(dir === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setDir(k === 'title' || k === 'discipline' || k === 'authorName' ? 'asc' : 'desc'); }
    setPage(0);
  };

  const head = (k: SortKey, align: 'left' | 'right' = 'left') => (
    <TableCell align={align} sortDirection={sortKey === k ? dir : false}>
      <TableSortLabel active={sortKey === k} direction={sortKey === k ? dir : 'asc'} onClick={() => onSort(k)}>
        {SORT_LABELS[k]}
      </TableSortLabel>
    </TableCell>
  );

  return (
    <Paper>
      <Box sx={{ p: 2, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '2fr 1.4fr 0.8fr 0.8fr 1.1fr' } }}>
        <TextField size="small" placeholder="Поиск по названию, автору, дисциплине" value={query}
          inputProps={{ 'data-testid': 'search' }}
          onChange={(e) => { setQuery(e.target.value); setPage(0); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} />
        <TextField select size="small" label="Дисциплина" value={discipline}
          onChange={(e) => { setDiscipline(e.target.value); setPage(0); }}>
          <MenuItem value="">Все дисциплины</MenuItem>
          {DISCIPLINES.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Семестр" value={semester}
          onChange={(e) => { setSemester(e.target.value); setPage(0); }}>
          <MenuItem value="">Все</MenuItem>
          {SEMESTERS.map((s) => <MenuItem key={s} value={String(s)}>{s}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Формат" value={fileType}
          onChange={(e) => { setFileType(e.target.value); setPage(0); }}>
          <MenuItem value="">Все</MenuItem>
          {FILE_TYPES.map((t) => <MenuItem key={t} value={t}>{t.toUpperCase()}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Сортировка" value={`${sortKey}:${dir}`}
          onChange={(e) => { const [k, d] = e.target.value.split(':'); setSortKey(k as SortKey); setDir(d as 'asc' | 'desc'); setPage(0); }}>
          <MenuItem value="createdAt:desc">Сначала новые</MenuItem>
          <MenuItem value="createdAt:asc">Сначала старые</MenuItem>
          <MenuItem value="avgRating:desc">По рейтингу</MenuItem>
          <MenuItem value="downloads:desc">По скачиваниям</MenuItem>
          <MenuItem value="title:asc">По названию (А–Я)</MenuItem>
          <MenuItem value="authorName:asc">По автору (А–Я)</MenuItem>
          <MenuItem value="discipline:asc">По дисциплине (А–Я)</MenuItem>
        </TextField>
      </Box>
      {hasFilters && (
        <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2, pb: 1 }}>
          <Typography variant="body2" color="text.secondary">Найдено: {filtered.length}</Typography>
          <Button size="small" onClick={() => { setQuery(''); setDiscipline(''); setSemester(''); setFileType(''); setPage(0); }}>
            Сбросить фильтры
          </Button>
        </Stack>
      )}
      <TableContainer>
        <Table size="medium" data-testid="registry">
          <TableHead>
            <TableRow>
              {head('title')}
              {head('discipline')}
              {head('authorName')}
              {head('createdAt')}
              {head('avgRating')}
              {head('downloads', 'right')}
              {extraColumn && <TableCell>{extraColumn.title}</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {pageItems.map((m) => (
              <TableRow key={m.id} hover>
                <TableCell sx={{ maxWidth: 360 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <FileTypeChip type={m.fileType} />
                    <Link href={`/materials/${m.id}`} style={{ fontWeight: 600, textDecoration: 'none', color: '#1f4e8c' }}>
                      {m.title}
                    </Link>
                  </Box>
                  {m.status === 'hidden' && <Chip label="Скрыт модератором" size="small" color="warning" sx={{ mt: 0.5 }} />}
                </TableCell>
                <TableCell>
                  {m.discipline}
                  <Typography variant="caption" display="block" color="text.secondary">{m.semester} семестр</Typography>
                </TableCell>
                <TableCell>
                  {m.authorName}
                  {m.official && (
                    <Chip icon={<VerifiedIcon />} label="Преподаватель" size="small" color="primary" variant="outlined"
                      sx={{ ml: 0.5, height: 20, '& .MuiChip-label': { px: 0.6, fontSize: 11 } }} />
                  )}
                </TableCell>
                <TableCell>{formatDate(m.createdAt)}</TableCell>
                <TableCell>
                  {m.avgRating !== null ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Rating value={m.avgRating} precision={0.1} readOnly size="small" />
                      <Typography variant="body2" fontWeight={600}>{m.avgRating.toFixed(1)}</Typography>
                      <Typography variant="caption" color="text.secondary">({m.reviewCount})</Typography>
                    </Box>
                  ) : <Typography variant="body2" color="text.secondary">нет оценок</Typography>}
                </TableCell>
                <TableCell align="right">{m.downloads}</TableCell>
                {extraColumn && <TableCell>{extraColumn.render(m)}</TableCell>}
              </TableRow>
            ))}
            {pageItems.length === 0 && (
              <TableRow>
                <TableCell colSpan={extraColumn ? 7 : 6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  {hasFilters ? 'По заданным условиям ничего не найдено' : emptyText ?? 'Материалов пока нет'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination component="div" count={filtered.length} page={page} rowsPerPage={perPage}
        onPageChange={(_e, p) => setPage(p)} rowsPerPageOptions={[10, 25, 50]}
        onRowsPerPageChange={(e) => { setPerPage(Number(e.target.value)); setPage(0); }}
        labelRowsPerPage="Строк на странице:" labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`} />
    </Paper>
  );
}
