'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { dashboardFor } from '@/lib/auth';
import { useAuth } from '@/store/useAuth';
import type { Role } from '@/types/auth';

const TARGET: Record<Role, string> = { rider: '/customer/book', driver: '/driver/dashboard' };

interface Props {
  role: Role;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}

/**
 * The "Book a ride" and "Drive with RideIn" buttons. 
 */
export function RoleLink({ role, className, children, onClick }: Props) {
  const init = useAuth((s) => s.init);
  const user = useAuth((s) => s.user);

  useEffect(() => { init(); }, [init]);

  const href = !user ? `/signup?role=${role}` : user.role === role ? TARGET[role] : dashboardFor(user.role);
  return <Link href={href} className={className} onClick={onClick}>{children}</Link>;
}