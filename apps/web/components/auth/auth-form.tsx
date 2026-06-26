'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { login, register, saveTokens } from '@/lib/client-api';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const isRegister = mode === 'register';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    try {
      const tokens = isRegister
        ? await register({ email, password })
        : await login({ email, password });
      saveTokens(tokens);
      router.push('/cart');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể kết nối đến Shoppi API.',
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>
          {isRegister ? 'Tạo tài khoản Shoppi' : 'Đăng nhập Shoppi'}
        </CardTitle>
        <CardDescription>
          {isRegister
            ? 'Dùng email và mật khẩu mạnh để bắt đầu mua sắm.'
            : 'Đăng nhập để xem giỏ hàng, thanh toán và theo dõi đơn.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ban@shoppi.vn"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Input
              id="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                isRegister
                  ? 'Ít nhất 8 ký tự, có chữ hoa và số'
                  : 'Nhập mật khẩu'
              }
              required
              minLength={8}
            />
          </div>

          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? 'Đang xử lý...' : isRegister ? 'Đăng ký' : 'Đăng nhập'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
            <Link
              href={isRegister ? '/login' : '/register'}
              className="font-semibold text-primary hover:underline"
            >
              {isRegister ? 'Đăng nhập' : 'Đăng ký ngay'}
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
