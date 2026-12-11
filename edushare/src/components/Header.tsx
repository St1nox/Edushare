'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppBar, Toolbar, Button, Box, Chip, IconButton, Menu, MenuItem, ListItemIcon, Divider, Typography } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import FolderIcon from '@mui/icons-material/Folder';
import { useAppDispatch, useAppSelector, selectCurrentUser } from '@/store';
import { logout } from '@/store/thunks';
import { can } from '@/lib/permissions';
import { ROLE_LABELS } from '@/lib/constants';
import styles from './Header.module.scss';

export default function Header() {
  const user = useAppSelector(selectCurrentUser);
  const hydrated = useAppSelector((s) => s.app.hydrated);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const path = usePathname();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const links = [
    { href: '/', label: 'Реестр', show: true },
    { href: '/upload', label: 'Загрузить', show: !!user },
    { href: '/analytics', label: 'Аналитика', show: can.viewAnalytics(user) },
    { href: '/moderation', label: 'Модерация', show: can.moderate(user) },
  ];

  const isActive = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <AppBar position="sticky" color="primary">
      <Toolbar className={styles.toolbar}>
        <Link href="/" className={styles.logo} data-testid="logo">
          <SchoolIcon />
          <span>EduShare</span>
        </Link>
        <Box className={styles.nav}>
          {links.filter((l) => l.show).map((l) => (
            <Button key={l.href} component={Link} href={l.href} color="inherit"
              className={isActive(l.href) ? styles.active : undefined}>
              {l.label}
            </Button>
          ))}
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        {hydrated && !user && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button component={Link} href="/login" color="inherit">Войти</Button>
            <Button component={Link} href="/register" variant="contained" color="secondary">Регистрация</Button>
          </Box>
        )}
        {user && (
          <>
            <Chip label={ROLE_LABELS[user.role]} size="small" className={styles.role} />
            <IconButton color="inherit" onClick={(e) => setAnchor(e.currentTarget)} aria-label="Меню пользователя">
              <AccountCircleIcon />
            </IconButton>
            <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography fontWeight={600}>{user.name}</Typography>
                <Typography variant="body2" color="text.secondary">{user.email}</Typography>
              </Box>
              <Divider />
              <MenuItem onClick={() => { setAnchor(null); router.push('/my'); }}>
                <ListItemIcon><FolderIcon fontSize="small" /></ListItemIcon>Мои материалы
              </MenuItem>
              <MenuItem onClick={() => { setAnchor(null); dispatch(logout()); router.push('/'); }}>
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>Выйти
              </MenuItem>
            </Menu>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
