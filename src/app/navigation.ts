import {
  BarChart3,
  CalendarDays,
  History,
  LayoutDashboard,
  Lock,
  Package,
  Settings,
  ShoppingCart,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { PermissionId, PublicUser, RouteId } from '../types';

export interface NavItem {
  id: RouteId;
  label: string;
  icon: LucideIcon;
  phase: 1 | 2 | 3 | 4;
  permission?: PermissionId;
  pjOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, phase: 4, permission: 'dashboard' },
  { id: 'kasir', label: 'Kasir', icon: ShoppingCart, phase: 2, permission: 'kasir' },
  { id: 'stok', label: 'Stok', icon: Package, phase: 2, permission: 'stok' },
  { id: 'riwayat', label: 'Riwayat', icon: History, phase: 3, permission: 'riwayat' },
  { id: 'laporan', label: 'Laporan', icon: BarChart3, phase: 4, permission: 'laporan' },
  { id: 'kas', label: 'Kas', icon: Wallet, phase: 3, permission: 'kas' },
  { id: 'tutup_kas', label: 'Tutup Kas', icon: Lock, phase: 3, permission: 'tutup_kas' },
  { id: 'jadwal', label: 'Jadwal', icon: CalendarDays, phase: 3, permission: 'jadwal' },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings, phase: 4, pjOnly: true },
];

export const ROUTE_TITLES: Record<RouteId, string> = {
  dashboard: 'Dashboard',
  kasir: 'Kasir / Penjualan',
  stok: 'Manajemen Stok',
  riwayat: 'Riwayat Transaksi',
  laporan: 'Laporan Penjualan',
  kas: 'Pengelolaan Kas',
  tutup_kas: 'Tutup Kas',
  jadwal: 'Jadwal Guru Piket',
  pengaturan: 'Pengaturan',
  profil: 'Profil Saya',
};

export function canAccessRoute(user: PublicUser, route: RouteId): boolean {
  if (route === 'profil') return true;
  if (user.role === 'GURU_PJ') return true;
  if (route === 'pengaturan') return false;
  return user.permissions.includes(route);
}

export function getVisibleNavItems(user: PublicUser): NavItem[] {
  return NAV_ITEMS.filter((item) => {
    if (item.pjOnly) return user.role === 'GURU_PJ';
    if (!item.permission) return true;
    return user.role === 'GURU_PJ' || user.permissions.includes(item.permission);
  });
}

export function getDefaultRoute(user: PublicUser): RouteId {
  const visible = getVisibleNavItems(user);
  return visible[0]?.id ?? 'profil';
}
