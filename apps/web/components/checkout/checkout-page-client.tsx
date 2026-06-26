'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { AuthRequired } from '@/components/account/auth-required';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { checkout, getAccessToken } from '@/lib/client-api';

type PaymentMethod = 'COD' | 'MOMO' | 'VNPAY';

export function CheckoutPageClient() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    setToken(getAccessToken());
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    setError(null);
    setIsPending(true);

    try {
      await checkout({
        token,
        paymentMethod,
        voucherCode,
        addressSnapshot: {
          fullName,
          phone,
          address,
          note,
        },
      });
      router.push('/orders');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể tạo đơn hàng.',
      );
    } finally {
      setIsPending(false);
    }
  }

  if (token === null) {
    return <AuthRequired title="Đăng nhập để thanh toán" />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
    >
      <Card>
        <CardHeader>
          <CardTitle>Thông tin nhận hàng</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="fullName">Họ và tên</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Nguyễn Văn A"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0900000000"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="address">Địa chỉ giao hàng</Label>
            <Textarea
              id="address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Số nhà, phường/xã, quận/huyện, tỉnh/thành phố"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="note">Ghi chú cho shop</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ví dụ: gọi trước khi giao, giao giờ hành chính..."
            />
          </div>
        </CardContent>
      </Card>

      <Card className="h-fit lg:sticky lg:top-28">
        <CardHeader>
          <CardTitle>Thanh toán</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Phương thức thanh toán</Label>
            <Select
              value={paymentMethod}
              onValueChange={(value: PaymentMethod) => setPaymentMethod(value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn phương thức" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="COD">Thanh toán khi nhận hàng</SelectItem>
                  <SelectItem value="MOMO">Ví MoMo</SelectItem>
                  <SelectItem value="VNPAY">VNPay</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="voucherCode">Mã giảm giá</Label>
            <Input
              id="voucherCode"
              value={voucherCode}
              onChange={(event) => setVoucherCode(event.target.value)}
              placeholder="SHOPPI10"
            />
            <p className="text-xs text-muted-foreground">
              Voucher hiện được lưu cùng đơn, module giảm giá sẽ xử lý ở bước
              sau.
            </p>
          </div>

          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? 'Đang tạo đơn...' : 'Đặt hàng'}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
