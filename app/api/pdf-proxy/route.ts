import { NextRequest, NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

function serveFallback() {
  try {
    const buf = readFileSync(join(process.cwd(), 'public', 'fallback', 'sample.pdf'));
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Resource unavailable' }, { status: 404 });
  }
}

export async function GET(request: NextRequest) {
  const pdfUrl = new URL(request.url).searchParams.get('url');
  if (!pdfUrl) return serveFallback();

  let targetUrl: URL;
  try {
    targetUrl = new URL(pdfUrl);
    if (!['http:', 'https:'].includes(targetUrl.protocol)) return serveFallback();
  } catch {
    return serveFallback();
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; EduPulse/1.0)',
        Accept: 'application/pdf, */*',
      },
      signal: AbortSignal.timeout(20000),
    });

    if (!upstream.ok) return serveFallback();

    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/pdf',
        'Content-Disposition': 'inline',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return serveFallback();
  }
}
