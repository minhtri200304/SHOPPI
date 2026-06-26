'use client';

import { useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  createProduct,
  updateProduct,
  type ProductWriteInput,
} from '@/lib/client-api';

export function ProductForm({
  mode,
  productId,
}: {
  mode: 'create' | 'edit';
  productId?: string;
}) {
  const router = useRouter();
  const [shopId, setShopId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'HIDDEN'>('ACTIVE');
  const [images, setImages] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const isCreate = mode === 'create';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    const imageUrls = images
      .split('\n')
      .map((url) => url.trim())
      .filter(Boolean);

    const payload: ProductWriteInput = {
      shopId: shopId || undefined,
      categoryId: categoryId || undefined,
      name: name || undefined,
      slug: slug || undefined,
      description: description || undefined,
      price: price ? Number(price) : undefined,
      stock: stock ? Number(stock) : undefined,
      status,
      images: imageUrls.length > 0 ? imageUrls : undefined,
    };

    try {
      if (isCreate) {
        await createProduct(payload);
      } else if (productId) {
        await updateProduct({ id: productId, data: payload });
      }
      router.push('/seller/products');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể lưu sản phẩm.',
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isCreate ? 'Tạo sản phẩm mới' : 'Cập nhật sản phẩm'}
        </CardTitle>
        <CardDescription>
          Vì ShopModule/Category API chưa có, bạn nhập `shopId` và `categoryId`
          từ database/seed trong giai đoạn MVP.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="shopId">Shop ID</Label>
              <Input
                id="shopId"
                value={shopId}
                onChange={(event) => setShopId(event.target.value)}
                required={isCreate}
                placeholder="UUID shop của bạn"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="categoryId">Category ID</Label>
              <Input
                id="categoryId"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                required={isCreate}
                placeholder="UUID danh mục"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Tên sản phẩm</Label>
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required={isCreate}
                placeholder="Tai nghe Bluetooth Shoppi"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                required={isCreate}
                placeholder="tai-nghe-bluetooth-shoppi"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="price">Giá</Label>
              <Input
                id="price"
                type="number"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required={isCreate}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="stock">Tồn kho</Label>
              <Input
                id="stock"
                type="number"
                min="0"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                required={isCreate}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Trạng thái</Label>
              <Select
                value={status}
                onValueChange={(value: 'ACTIVE' | 'HIDDEN') => setStatus(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ACTIVE">Đang bán</SelectItem>
                    <SelectItem value="HIDDEN">Ẩn</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description">Mô tả</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Mô tả nổi bật, chất liệu, bảo hành..."
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="images">Ảnh sản phẩm</Label>
            <Textarea
              id="images"
              value={images}
              onChange={(event) => setImages(event.target.value)}
              placeholder="Mỗi dòng một URL ảnh đã upload S3"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? 'Đang lưu...' : 'Lưu sản phẩm'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
