'use client';

import { useEffect, useState } from 'react';

function getRemaining() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const total = Math.max(0, end.getTime() - now.getTime());
  return {
    hours: Math.floor(total / 3_600_000),
    minutes: Math.floor((total % 3_600_000) / 60_000),
    seconds: Math.floor((total % 60_000) / 1000),
  };
}

export function Countdown() {
  const [remaining, setRemaining] = useState(getRemaining);

  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(getRemaining()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="flex items-center gap-1.5" aria-label="Thời gian còn lại">
      {[remaining.hours, remaining.minutes, remaining.seconds].map(
        (value, index) => (
          <span key={index} className="contents">
            <span className="grid min-w-8 place-items-center rounded-md bg-foreground px-1.5 py-1 text-xs font-bold tabular-nums text-white">
              {value.toString().padStart(2, '0')}
            </span>
            {index < 2 ? <strong className="text-primary">:</strong> : null}
          </span>
        ),
      )}
    </div>
  );
}
