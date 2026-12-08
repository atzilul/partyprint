import {readFile} from 'fs/promises';
import {join} from 'path';
import {NextResponse} from 'next/server';

/**
 * /eventplanners: standalone static landing page for event producers.
 * Served as raw HTML (not a React page) because it was designed as a
 * self-contained document with its own styles and scripts.
 * Images are the draft's own, served unchanged by app/eventplanners/img/[name]/route.ts.
 * Not cached, so an edit shows on the next visit.
 */
export async function GET() {
  const html = await readFile(
    join(process.cwd(), 'static-pages', 'eventplanners.html'),
    'utf-8',
  );
  return new NextResponse(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache, must-revalidate',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}
