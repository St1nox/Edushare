'use client';

import { useParams, useRouter } from 'next/navigation';
import { Alert, Typography } from '@mui/material';
import Guard from '@/components/Guard';
import MaterialForm from '@/components/MaterialForm';
import { useAppDispatch, useAppSelector, selectCurrentUser } from '@/store';
import { editMaterial } from '@/store/thunks';
import { can } from '@/lib/permissions';

export default function EditClient() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const material = useAppSelector((s) => s.data.materials.find((m) => m.id === id));

  return (
    <>
      <div className="page-title"><Typography variant="h4">Редактирование материала</Typography></div>
      <Guard allow={(u) => !!u}>
        {!material ? (
          <Alert severity="error">Материал не найден</Alert>
        ) : !can.editMaterial(user, material) ? (
          <Alert severity="warning">Редактировать можно только собственные материалы.</Alert>
        ) : (
          <MaterialForm mode="edit" currentFileName={material.fileName} onCancel={() => router.back()}
            initial={{ title: material.title, discipline: material.discipline, semester: material.semester, description: material.description }}
            onSubmit={async (v) => {
              await dispatch(editMaterial(material.id, v));
              router.push(`/materials/${material.id}`);
            }} />
        )}
      </Guard>
    </>
  );
}
