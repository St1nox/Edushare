'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Typography, Paper, Box, TextField, MenuItem, Table, TableHead, TableRow, TableCell, TableBody, Rating, Stack, Button,
} from '@mui/material';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Cell,
} from 'recharts';
import Guard from '@/components/Guard';
import { useAppSelector, selectPublishedStats } from '@/store';
import { can } from '@/lib/permissions';
import { DISCIPLINES, SEMESTERS } from '@/lib/constants';
import { authorRatings, disciplineStats, ratingDistribution, topMaterials, uploadsByMonth } from '@/lib/analytics';
import styles from './analytics.module.scss';

const PERIODS = [
  { value: 'all', label: 'За всё время' },
  { value: '365', label: 'За последний год' },
  { value: '180', label: 'За полгода' },
  { value: '30', label: 'За месяц' },
];

const short = (s: string) => (s.length > 16 ? s.slice(0, 15) + '…' : s);

export default function AnalyticsPage() {
  return (
    <>
      <div className="page-title"><Typography variant="h4">Аналитика</Typography></div>
      <Guard allow={can.viewAnalytics} deniedText="Раздел «Аналитика» доступен преподавателям, модераторам и администраторам.">
        <AnalyticsContent />
      </Guard>
    </>
  );
}

function AnalyticsContent() {
  const all = useAppSelector(selectPublishedStats);
  const reviewsAll = useAppSelector((s) => s.data.reviews);
  const [discipline, setDiscipline] = useState('');
  const [semester, setSemester] = useState('');
  const [period, setPeriod] = useState('all');
  const [metric, setMetric] = useState<'materials' | 'downloads' | 'rating'>('materials');

  const stats = useMemo(() => {
    const from = period === 'all' ? 0 : Date.now() - Number(period) * 86400000;
    return all.filter((m) => (!discipline || m.discipline === discipline)
      && (!semester || m.semester === Number(semester))
      && new Date(m.createdAt).getTime() >= from);
  }, [all, discipline, semester, period]);

  const ids = useMemo(() => new Set(stats.map((m) => m.id)), [stats]);
  const reviews = useMemo(() => reviewsAll.filter((r) => ids.has(r.materialId)), [reviewsAll, ids]);
  const disc = useMemo(() => disciplineStats(stats), [stats]);
  const authors = useMemo(() => authorRatings(stats).filter((a) => a.rating !== null).slice(0, 10), [stats]);
  const top = useMemo(() => topMaterials(stats, 10), [stats]);
  const months = useMemo(() => uploadsByMonth(stats), [stats]);
  const dist = useMemo(() => ratingDistribution(reviews), [reviews]);

  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(2) : '—';
  const discChart = disc.map((d) => ({ name: short(d.discipline), full: d.discipline, materials: d.materials, downloads: d.downloads, rating: d.rating ?? 0 }));
  const metricLabel = { materials: 'Материалов', downloads: 'Скачиваний', rating: 'Средний рейтинг' }[metric];

  return (
    <>
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1.3fr auto' }, alignItems: 'center' }}>
          <TextField select size="small" label="Дисциплина" value={discipline} onChange={(e) => setDiscipline(e.target.value)}>
            <MenuItem value="">Все дисциплины</MenuItem>
            {DISCIPLINES.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Семестр" value={semester} onChange={(e) => setSemester(e.target.value)}>
            <MenuItem value="">Все</MenuItem>
            {SEMESTERS.map((s) => <MenuItem key={s} value={String(s)}>{s}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Период" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map((p) => <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>)}
          </TextField>
          <Button onClick={() => { setDiscipline(''); setSemester(''); setPeriod('all'); }}>Сбросить</Button>
        </Box>
      </Paper>

      <Box className={styles.kpis}>
        {[
          ['Материалов', stats.length],
          ['Отзывов', reviews.length],
          ['Средняя оценка', avg],
          ['Скачиваний', stats.reduce((a, m) => a + m.downloads, 0)],
          ['Авторов', new Set(stats.map((m) => m.authorId)).size],
        ].map(([label, value]) => (
          <Paper key={label} className={styles.kpi}>
            <Typography variant="h5" color="primary">{value}</Typography>
            <Typography className="muted" variant="body2">{label}</Typography>
          </Paper>
        ))}
      </Box>

      <Box className={styles.grid}>
        <Paper className={styles.card}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="h6">Статистика по дисциплинам</Typography>
            <TextField select size="small" value={metric} onChange={(e) => setMetric(e.target.value as typeof metric)} sx={{ minWidth: 180 }}>
              <MenuItem value="materials">Количество материалов</MenuItem>
              <MenuItem value="downloads">Скачивания</MenuItem>
              <MenuItem value="rating">Средний рейтинг</MenuItem>
            </TextField>
          </Stack>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={discChart} margin={{ top: 8, right: 8, left: 16, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" angle={-35} textAnchor="end" interval={0} fontSize={11} height={70} />
              <YAxis fontSize={12} domain={metric === 'rating' ? [0, 5] : [0, 'auto']} allowDecimals={metric === 'rating'} />
              <Tooltip labelFormatter={(_l, p) => p?.[0]?.payload?.full ?? ''} />
              <Bar dataKey={metric} name={metricLabel} fill="#1f4e8c" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Paper>

        <Paper className={styles.card}>
          <Typography variant="h6" sx={{ mb: 1 }}>Распределение оценок</Typography>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dist} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="rating" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Отзывов" radius={[4, 4, 0, 0]}>
                {dist.map((d, i) => <Cell key={d.rating} fill={['#c62828', '#ef6c00', '#f9a825', '#7cb342', '#2e7d32'][i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Paper>

        <Paper className={`${styles.card} ${styles.wide}`}>
          <Typography variant="h6" sx={{ mb: 1 }}>Загрузки материалов по месяцам</Typography>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={months} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" name="Загружено" stroke="#e07a1f" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Paper>

        <Paper className={styles.card}>
          <Typography variant="h6" sx={{ mb: 1 }}>Топ материалов</Typography>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>#</TableCell><TableCell>Материал</TableCell><TableCell>Оценка</TableCell><TableCell align="right">Скач.</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {top.map((m, i) => (
                <TableRow key={m.id}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell><Link href={`/materials/${m.id}`}>{m.title}</Link></TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{m.avgRating!.toFixed(1)} <Typography component="span" variant="caption" className="muted">({m.reviewCount})</Typography></TableCell>
                  <TableCell align="right">{m.downloads}</TableCell>
                </TableRow>
              ))}
              {top.length === 0 && <TableRow><TableCell colSpan={4} className="muted">Нет оценённых материалов</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Paper>

        <Paper className={styles.card}>
          <Typography variant="h6" sx={{ mb: 1 }}>Рейтинг авторов</Typography>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>#</TableCell><TableCell>Автор</TableCell><TableCell>Рейтинг</TableCell><TableCell align="right">Мат.</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {authors.map((a, i) => (
                <TableRow key={a.authorId}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{a.name}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}><Rating value={a.rating} precision={0.1} readOnly size="small" sx={{ verticalAlign: 'middle' }} /> {a.rating!.toFixed(1)}</TableCell>
                  <TableCell align="right">{a.materials}</TableCell>
                </TableRow>
              ))}
              {authors.length === 0 && <TableRow><TableCell colSpan={4} className="muted">Нет данных</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Paper>

        <Paper className={`${styles.card} ${styles.wide}`}>
          <Typography variant="h6" sx={{ mb: 1 }}>Сводная таблица по дисциплинам</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Дисциплина</TableCell><TableCell align="right">Материалов</TableCell><TableCell align="right">Отзывов</TableCell>
                <TableCell align="right">Скачиваний</TableCell><TableCell align="right">Средний рейтинг</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {disc.map((d) => (
                <TableRow key={d.discipline}>
                  <TableCell>{d.discipline}</TableCell>
                  <TableCell align="right">{d.materials}</TableCell>
                  <TableCell align="right">{d.reviews}</TableCell>
                  <TableCell align="right">{d.downloads}</TableCell>
                  <TableCell align="right">{d.rating?.toFixed(1) ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </Box>
    </>
  );
}
