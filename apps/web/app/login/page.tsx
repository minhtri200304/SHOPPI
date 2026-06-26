import type { Metadata } from 'next';

import { AuthForm } from '@/components/auth/auth-form';
import { SiteHeader } from '@/components/layout/site-header';

export const metadata: Metadata = {
  title: 'Đăng nhập',
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="container grid min-h-[calc(100vh-7rem)] place-items-center py-10">
        <AuthForm mode="login" />
      </main>
    </>
  );
}
