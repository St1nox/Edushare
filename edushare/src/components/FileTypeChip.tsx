import { Chip } from '@mui/material';
import type { FileType } from '@/lib/types';

const COLORS: Record<FileType, string> = {
  pdf: '#c62828', doc: '#1565c0', docx: '#1565c0', ppt: '#d84315', pptx: '#d84315', txt: '#546e7a',
};

export default function FileTypeChip({ type }: { type: FileType }) {
  return (
    <Chip label={type.toUpperCase()} size="small"
      sx={{ bgcolor: COLORS[type], color: '#fff', fontWeight: 700, fontSize: 11, height: 22 }} />
  );
}
