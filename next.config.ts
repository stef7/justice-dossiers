import { withPayload } from '@payloadcms/next/withPayload';
import type { NextConfig } from 'next';

// The admin's upright font, as src/brand/brand.scss names it. Preloading it lets the browser start
// the download before it reads the stylesheet. Fonts are fetched in CORS mode, so the preload needs
// `crossorigin` too, or the browser fetches the file a second time.
const adminFontPreload = {
  source: '/admin/:path*',
  headers: [
    {
      key: 'Link',
      value:
        '</fonts/AtkinsonHyperlegibleNext.woff2>; rel=preload; as=font; type="font/woff2"; crossorigin',
    },
  ],
} as const satisfies Awaited<ReturnType<NonNullable<NextConfig['headers']>>>[number];

const nextConfig: NextConfig = {
  headers: () => [adminFontPreload],
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  // Packages with Cloudflare Workers (workerd) specific code
  // Read more: https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: ['jose', 'pg-cloudflare'],

  // Your Next.js config here
  // Next types the webpack config as any; this names the one part changed here.
  webpack: (webpackConfig: {
    module: { rules: object[] };
    resolve: { extensionAlias?: Record<string, string[]> };
  }) => {
    // `import text from './file.md?raw'` gives the file's text, as it does in Vite (and so in tests).
    // The connector serves skill files this way (src/connector/skills.ts).
    webpackConfig.module.rules.push({ resourceQuery: /raw/u, type: 'asset/source' });
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    };

    return webpackConfig;
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
