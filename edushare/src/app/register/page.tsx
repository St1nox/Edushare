'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Formik, Form } from 'formik';
import { Paper, Typography, TextField, Button, Alert } from '@mui/material';
import { useAppDispatch } from '@/store';
import { register } from '@/store/thunks';
import { registerSchema } from '@/lib/validation';
import styles from '../auth.module.scss';

const FIELDS = [
  { name: 'name', label: 'Фамилия и имя', type: 'text' },
  { name: 'email', label: 'E-mail', type: 'email' },
  { name: 'group', label: 'Учебная группа (необязательно)', type: 'text' },
  { name: 'password', label: 'Пароль', type: 'password' },
  { name: 'confirm', label: 'Повторите пароль', type: 'password' },
] as const;

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className={styles.wrap}>
      <Paper className={styles.card}>
        <Typography variant="h5" gutterBottom>Регистрация</Typography>
        <Typography className="muted" variant="body2">
          Новые пользователи получают роль «Студент». Роль преподавателя или модератора назначает администратор.
        </Typography>
        <Formik
          initialValues={{ name: '', email: '', group: '', password: '', confirm: '' }}
          validationSchema={registerSchema}
          onSubmit={async (v, { setSubmitting }) => {
            setError(null);
            try {
              await dispatch(register(v));
              router.push('/');
            } catch (e) {
              setError((e as Error).message);
              setSubmitting(false);
            }
          }}
        >
          {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
            <Form noValidate>
              {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
              {FIELDS.map((f) => (
                <TextField key={f.name} fullWidth margin="normal" label={f.label} name={f.name} type={f.type}
                  value={values[f.name]} onChange={handleChange} onBlur={handleBlur}
                  error={touched[f.name] && !!errors[f.name]} helperText={touched[f.name] && errors[f.name]} />
              ))}
              <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 2 }} disabled={isSubmitting}>
                Зарегистрироваться
              </Button>
              <Typography sx={{ mt: 2 }} className="muted">
                Уже есть учётная запись? <Link href="/login">Войти</Link>
              </Typography>
            </Form>
          )}
        </Formik>
      </Paper>
    </div>
  );
}
