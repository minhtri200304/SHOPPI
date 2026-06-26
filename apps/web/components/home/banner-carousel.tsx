'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect } from 'react';

import { Button } from '@/components/ui/button';

const slides = [
  {
    title: 'Siêu hội mua sắm',
    description: 'Săn deal công nghệ, giảm đến 50% trong hôm nay.',
    action: 'Khám phá ngay',
    href: '/products?category=dien-tu&sort=bestseller',
    image:
      'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=1600&q=90',
    tone: 'from-[#ff5b3a] to-[#ef3e27]',
  },
  {
    title: 'Đẹp hơn mỗi ngày',
    description: 'Mỹ phẩm chính hãng, ưu đãi dịu dàng cho làn da.',
    action: 'Mua ngay',
    href: '/products?category=lam-dep&sort=newest',
    image:
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1600&q=90',
    tone: 'from-[#b95d78] to-[#8e4968]',
  },
  {
    title: 'Nâng cấp góc sống',
    description: 'Đồ gia dụng tinh gọn, giao nhanh tận cửa.',
    action: 'Xem bộ sưu tập',
    href: '/products?category=nha-cua&sort=newest',
    image:
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1600&q=90',
    tone: 'from-[#166466] to-[#17494b]',
  },
];

export function BannerCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const timer = window.setInterval(() => emblaApi.scrollNext(), 5000);
    return () => window.clearInterval(timer);
  }, [emblaApi]);

  return (
    <section className="bg-white py-5 sm:py-7">
      <div className="container">
        <div
          className="group relative overflow-hidden rounded-2xl"
          ref={emblaRef}
        >
          <div className="flex">
            {slides.map((slide) => (
              <article
                key={slide.title}
                className={`relative min-w-0 flex-[0_0_100%] overflow-hidden bg-gradient-to-r ${slide.tone}`}
              >
                <div className="relative z-10 flex min-h-[310px] max-w-xl flex-col justify-center gap-5 px-7 py-12 text-white sm:min-h-[390px] sm:px-14 lg:min-h-[430px] lg:px-20">
                  <h1 className="max-w-lg text-3xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                    {slide.title}
                  </h1>
                  <p className="max-w-md text-sm text-white/85 sm:text-lg">
                    {slide.description}
                  </p>
                  <div>
                    <Button
                      asChild
                      variant="secondary"
                      size="lg"
                      className="rounded-full"
                    >
                      <Link href={slide.href}>{slide.action}</Link>
                    </Button>
                  </div>
                </div>
                <div className="absolute inset-y-0 right-0 w-1/2 sm:w-[58%]">
                  <Image
                    src={slide.image}
                    alt=""
                    fill
                    priority={slide === slides[0]}
                    sizes="(max-width: 768px) 50vw, 58vw"
                    className="object-cover [mask-image:linear-gradient(to_right,transparent,black_35%)]"
                  />
                </div>
              </article>
            ))}
          </div>
          <Button
            variant="secondary"
            size="icon"
            onClick={scrollPrev}
            aria-label="Banner trước"
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full opacity-0 shadow-lg transition group-hover:opacity-100 sm:inline-flex"
          >
            <ArrowLeft />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={scrollNext}
            aria-label="Banner tiếp theo"
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full opacity-0 shadow-lg transition group-hover:opacity-100 sm:inline-flex"
          >
            <ArrowRight />
          </Button>
        </div>
      </div>
    </section>
  );
}
