import Link from 'next/link';

import { categories } from '@/lib/catalog';

export function CategoryHighlights() {
  return (
    <section className="bg-white pb-8">
      <div className="container">
        <div className="rounded-2xl border bg-white p-4 shadow-sm sm:p-7">
          <h2 className="mb-5 text-lg font-bold sm:text-2xl">
            Danh mục nổi bật
          </h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-5">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.slug}
                  href={`/products?category=${category.slug}`}
                  className="group flex flex-col items-center gap-3 rounded-xl p-2 text-center transition hover:bg-primary/5"
                >
                  <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary transition group-hover:-translate-y-1 group-hover:bg-primary group-hover:text-primary-foreground sm:size-16">
                    <Icon className="size-7" strokeWidth={1.8} />
                  </span>
                  <span className="text-xs font-medium sm:text-sm">
                    {category.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
