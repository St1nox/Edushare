'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Formik, Form } from 'formik';
import { Paper, Typography, Rating, TextField, Button, Box, Alert, Divider, IconButton, Tooltip, Avatar } from '@mui/material';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import type { Material } from '@/lib/types';
import { useAppDispatch, useAppSelector, selectCurrentUser, selectPublicUsers } from '@/store';
import { submitReview } from '@/store/thunks';
import { dataActions } from '@/store/dataSlice';
import { appActions } from '@/store/appSlice';
import { reviewSchema } from '@/lib/validation';
import { can } from '@/lib/permissions';
import { formatDateTime, pluralRu } from '@/lib/utils';

export default function Reviews({ material }: { material: Material }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const users = useAppSelector(selectPublicUsers);
  const reviews = useAppSelector((s) => s.data.reviews)
    .filter((r) => r.materialId === material.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const [error, setError] = useState<string | null>(null);
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  return (
    <Paper sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h6">Отзывы</Typography>
        {reviews.length > 0 && (
          <>
            <Rating value={avg} precision={0.1} readOnly />
            <Typography fontWeight={700}>{avg.toFixed(1)}</Typography>
            <Typography className="muted">
              {reviews.length} {pluralRu(reviews.length, 'отзыв', 'отзыва', 'отзывов')}
            </Typography>
          </>
        )}
      </Box>

      {!user && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <Link href="/login">Войдите</Link>, чтобы оставить отзыв.
        </Alert>
      )}
      {user && !can.review(user, material) && (
        <Alert severity="info" sx={{ mb: 2 }}>Вы автор этого материала — оценивать собственные материалы нельзя.</Alert>
      )}
      {user && can.review(user, material) && (
        <Formik
          enableReinitialize
          initialValues={{ rating: mine?.rating ?? 0, text: mine?.text ?? '' }}
          validationSchema={reviewSchema}
          onSubmit={async (v, { setSubmitting }) => {
            setError(null);
            try { await dispatch(submitReview(material.id, v.rating, v.text)); }
            catch (e) { setError((e as Error).message); }
            setSubmitting(false);
          }}
        >
          {({ values, errors, touched, handleChange, handleBlur, setFieldValue, isSubmitting }) => (
            <Form noValidate>
              <Box sx={{ p: 2, mb: 2, bgcolor: '#f8fafc', borderRadius: 2 }}>
                <Typography variant="subtitle2" gutterBottom>{mine ? 'Ваш отзыв (можно изменить)' : 'Ваша оценка'}</Typography>
                {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
                <Rating name="rating" size="large" value={values.rating || null}
                  onChange={(_e, v) => setFieldValue('rating', v ?? 0)} />
                {touched.rating && errors.rating && <Typography color="error" variant="caption" display="block">{errors.rating}</Typography>}
                <TextField fullWidth multiline minRows={2} margin="dense" name="text" placeholder="Что было полезно? Чего не хватило?"
                  value={values.text} onChange={handleChange} onBlur={handleBlur}
                  error={touched.text && !!errors.text} helperText={touched.text && errors.text} />
                <Button type="submit" variant="contained" sx={{ mt: 1 }} disabled={isSubmitting}>
                  {mine ? 'Обновить отзыв' : 'Отправить отзыв'}
                </Button>
              </Box>
            </Form>
          )}
        </Formik>
      )}

      {reviews.length === 0 && <Typography className="muted">Отзывов пока нет. Будьте первым!</Typography>}
      {reviews.map((r, i) => {
        const author = users.find((u) => u.id === r.userId);
        const canDelete = !!user && (user.id === r.userId || can.moderate(user));
        return (
          <Box key={r.id} data-testid="review">
            {i > 0 && <Divider sx={{ my: 1.5 }} />}
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
              <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 15 }}>
                {(author?.name ?? '?').charAt(0)}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Typography fontWeight={600}>{author?.name ?? 'Удалённый пользователь'}</Typography>
                  <Rating value={r.rating} readOnly size="small" />
                  <Typography variant="caption" className="muted">{formatDateTime(r.createdAt)}</Typography>
                </Box>
                <Typography sx={{ mt: 0.5 }}>{r.text}</Typography>
              </Box>
              {canDelete && (
                <Tooltip title="Удалить отзыв">
                  <IconButton size="small" onClick={() => {
                    if (!confirm('Удалить отзыв?')) return;
                    dispatch(dataActions.deleteReview({ id: r.id, by: user!.id }));
                    dispatch(appActions.notify('Отзыв удалён', 'info'));
                  }}><DeleteIcon fontSize="small" /></IconButton>
                </Tooltip>
              )}
            </Box>
          </Box>
        );
      })}
    </Paper>
  );
}
