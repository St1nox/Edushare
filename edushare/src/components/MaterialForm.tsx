'use client';

import { useRef, useState } from 'react';
import { Formik, Form } from 'formik';
import { Paper, TextField, MenuItem, Button, Alert, Box, Typography, Stack } from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { DISCIPLINES, SEMESTERS } from '@/lib/constants';
import { uploadSchema, editSchema } from '@/lib/validation';
import { formatSize } from '@/lib/utils';
import styles from './MaterialForm.module.scss';

export interface MaterialFormValues {
  title: string;
  discipline: string;
  semester: number;
  description: string;
  file: File | null;
}

export default function MaterialForm({ initial, mode, currentFileName, onSubmit, onCancel }: {
  initial?: Partial<MaterialFormValues>;
  mode: 'create' | 'edit';
  currentFileName?: string;
  onSubmit: (v: MaterialFormValues) => Promise<void>;
  onCancel?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Paper sx={{ p: { xs: 2, md: 4 } }}>
      <Formik<MaterialFormValues>
        initialValues={{ title: '', discipline: '', semester: 1, description: '', file: null, ...initial }}
        validationSchema={mode === 'create' ? uploadSchema : editSchema}
        onSubmit={async (v, { setSubmitting }) => {
          setError(null);
          try {
            await onSubmit(v);
          } catch (e) {
            setError((e as Error).message || 'Не удалось сохранить материал. Повторите попытку.');
            setSubmitting(false);
          }
        }}
      >
        {({ values, errors, touched, handleChange, handleBlur, setFieldValue, setFieldTouched, isSubmitting }) => (
          <Form noValidate>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <TextField fullWidth margin="normal" label="Название материала" name="title"
              value={values.title} onChange={handleChange} onBlur={handleBlur}
              error={touched.title && !!errors.title} helperText={touched.title && errors.title} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '3fr 1fr' }, gap: 2 }}>
              <TextField select fullWidth margin="normal" label="Дисциплина" name="discipline"
                value={values.discipline} onChange={handleChange} onBlur={handleBlur}
                error={touched.discipline && !!errors.discipline} helperText={touched.discipline && errors.discipline}>
                {DISCIPLINES.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </TextField>
              <TextField select fullWidth margin="normal" label="Семестр" name="semester"
                value={values.semester} onChange={handleChange} onBlur={handleBlur}>
                {SEMESTERS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Box>
            <TextField fullWidth margin="normal" label="Описание" name="description" multiline minRows={4}
              value={values.description} onChange={handleChange} onBlur={handleBlur}
              error={touched.description && !!errors.description}
              helperText={(touched.description && errors.description) || `${values.description.length}/2000`} />

            <Box
              className={`${styles.drop} ${touched.file && errors.file ? styles.dropError : ''}`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) { setFieldValue('file', f); setFieldTouched('file', true, false); }
              }}
            >
              <input ref={inputRef} type="file" hidden name="file" data-testid="file-input"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                onChange={(e) => {
                  const f = e.currentTarget.files?.[0] ?? null;
                  setFieldValue('file', f);
                  setFieldTouched('file', true, false);
                }} />
              <AttachFileIcon color="primary" />
              {values.file ? (
                <Typography><b>{values.file.name}</b> · {formatSize(values.file.size)}</Typography>
              ) : (
                <Typography>
                  {mode === 'edit' && currentFileName
                    ? <>Текущий файл: <b>{currentFileName}</b>. Нажмите, чтобы заменить</>
                    : 'Нажмите или перетащите файл сюда'}
                </Typography>
              )}
              <Typography variant="caption" className="muted">PDF, DOC, DOCX, PPT, PPTX, TXT · до 50 МБ</Typography>
            </Box>
            {touched.file && errors.file && (
              <Typography color="error" variant="caption" sx={{ ml: 1.5 }}>{errors.file as string}</Typography>
            )}

            <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
              <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
                {isSubmitting ? 'Сохранение…' : mode === 'create' ? 'Загрузить' : 'Сохранить изменения'}
              </Button>
              {onCancel && <Button size="large" onClick={onCancel}>Отмена</Button>}
            </Stack>
          </Form>
        )}
      </Formik>
    </Paper>
  );
}
