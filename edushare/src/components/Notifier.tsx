'use client';

import { Snackbar, Alert } from '@mui/material';
import { useAppDispatch, useAppSelector } from '@/store';
import { appActions } from '@/store/appSlice';

export default function Notifier() {
  const notice = useAppSelector((s) => s.app.notice);
  const dispatch = useAppDispatch();
  return (
    <Snackbar
      key={notice?.id}
      open={!!notice}
      autoHideDuration={3500}
      onClose={() => dispatch(appActions.clearNotice())}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      {notice ? (
        <Alert severity={notice.severity} variant="filled" onClose={() => dispatch(appActions.clearNotice())}>
          {notice.text}
        </Alert>
      ) : undefined}
    </Snackbar>
  );
}
