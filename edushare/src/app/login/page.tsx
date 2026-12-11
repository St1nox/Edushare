'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Formik, Form } from 'formik';
import { Paper, Typography, TextField, Button, Alert, Box, Table, TableBody, TableRow, TableCell } from '@mui/material';
import { useAppDispatch } from '@/store';
import { login } from '@/store/thunks';
import { loginSchema } from '@/lib/validation';
import styles from '../auth.module.scss';

const DEMO = [
  { role: 'Студент', email: 'student@edushare.ru', password: 'student123' },
  { role: 'Преподаватель', email: 'petrov@edushare.ru', password: 'demo123' },
  { role: 'Модератор', email: 'moder@edushare.ru', password: 'moder123' },
  { role: 'Администратор', email: 'admin@edushare.ru', password: 'admin123' },
];

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className={styles.wrap}>
      <Paper className={styles.card}>
        <Typography variant="h5" gutterBottom>Вход в EduShare</Typography>
        <Formik
          initialValues={{ email: '', password: '' }}
          validationSchema={loginSchema}
          onSubmit={async (v, { setSubmitting }) => {
            setError(null);
            try {
              await dispatch(login(v.email, v.password));
              router.push('/');
            } catch (e) {
              setError((e as Error).message);
              setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, handleChange, handleBlur, isSubmitting, setValues }) => (
            <Form noValidate>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
              <TextField fullWidth margin="normal" label="E-mail" name="email" type="email" autoComplete="username"
                value={values.email} onChange={handleChange} onBlur={handleBlur}
                error={touched.email && !!errors.email} helperText={touched.email && errors.email} />
              <TextField fullWidth margin="normal" label="Пароль" name="password" type="password" autoComplete="current-password"
                value={values.password} onChange={handleChange} onBlur={handleBlur}
                error={touched.password && !!errors.password} helperText={touched.password && errors.password} />
              <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 2 }} disabled={isSubmitting}>
                Войти
              </Button>
              <Typography sx={{ mt: 2 }} className="muted">
                Нет учётной записи? <Link href="/register">Зарегистрироваться</Link>
              </Typography>

              <Box className={styles.demo}>
                <Typography variant="subtitle2" gutterBottom>Демо-учётные записи (нажмите, чтобы подставить)</Typography>
                <Table size="small">
                  <TableBody>
                    {DEMO.map((d) => (
                      <TableRow key={d.email} hover sx={{ cursor: 'pointer' }}
                        onClick={() => setValues({ email: d.email, password: d.password })}>
                        <TableCell>{d.role}</TableCell>
                        <TableCell>{d.email}</TableCell>
                        <TableCell>{d.password}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Form>
          )}
        </Formik>
      </Paper>
    </div>
  );
}
