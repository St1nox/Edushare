'use client';

import { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem } from '@mui/material';

const REASONS = [
  'Материал не относится к учебной дисциплине',
  'Реклама или спам',
  'Нарушение авторских прав',
  'Подозрение на вредоносное содержимое',
  'Некорректное или оскорбительное содержание',
];

export default function HideDialog({ open, onClose, onConfirm }: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState(REASONS[0]);
  const [comment, setComment] = useState('');
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Скрыть материал</DialogTitle>
      <DialogContent>
        <TextField select fullWidth margin="normal" label="Причина" value={reason} onChange={(e) => setReason(e.target.value)}>
          {REASONS.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
        </TextField>
        <TextField fullWidth margin="normal" label="Комментарий (необязательно)" value={comment} onChange={(e) => setComment(e.target.value)} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Отмена</Button>
        <Button variant="contained" color="warning" onClick={() => { onConfirm(comment ? `${reason}: ${comment}` : reason); setComment(''); }}>
          Скрыть
        </Button>
      </DialogActions>
    </Dialog>
  );
}
