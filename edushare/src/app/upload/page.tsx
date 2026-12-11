'use client';

import { useRouter } from 'next/navigation';
import { Alert, Typography } from '@mui/material';
import Guard from '@/components/Guard';
import MaterialForm from '@/components/MaterialForm';
import { useAppDispatch, useAppSelector, selectCurrentUser } from '@/store';
import { uploadMaterial } from '@/store/thunks';

export default function UploadPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);

  return (
    <>
      <div className="page-title"><Typography variant="h4">Загрузка учебного материала</Typography></div>
      <Guard allow={(u) => !!u}>
        {user?.uploadBlocked ? (
          <Alert severity="error">
            Загрузка материалов для вашей учётной записи ограничена модератором. Обратитесь к администратору.
          </Alert>
        ) : (
          <MaterialForm mode="create" onCancel={() => router.back()}
            onSubmit={async (v) => {
              const id = await dispatch(uploadMaterial(v));
              router.push(`/materials/${id}`);
            }} />
        )}
      </Guard>
    </>
  );
}
