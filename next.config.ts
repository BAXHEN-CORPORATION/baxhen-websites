import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)
import { redirects } from './redirects'

const NEXT_PUBLIC_SERVER_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.__NEXT_PRIVATE_ORIGIN || 'http://localhost:3000'

const nextConfig: NextConfig = {
  // Temporarily required on Windows until Next.js fixes Turbopack Sass resolution.
  // See: https://github.com/vercel/next.js/issues/86431
  sassOptions: {
    loadPaths: ['./node_modules/@payloadcms/ui/dist/scss/'],
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/assets/**',
      },
    ],
    qualities: [100],
    remotePatterns: [
      ...[NEXT_PUBLIC_SERVER_URL /* 'https://example.com' */].map((item) => {
        const url = new URL(item)

        return {
          hostname: url.hostname,
          protocol: url.protocol.replace(':', '') as 'http' | 'https',
        }
      }),
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  reactStrictMode: true,
  redirects,
  async rewrites() {
    return [
      ...['', 'curriculo', 'curriculo-simples', 'exemplos-de-curriculo', 'curriculo-sem-experiencia', 'curriculo-para-estagio', 'curriculo-online-gratis', 'curriculo-europass', 'diario-de-estagio', 'revisao-curriculo', 'app-diario-profissional', 'privacidade', 'sobre'].map((slug) => ({
        source: `/primeiro-contrato${slug ? `/${slug}` : ''}`,
        destination: `/primeiro-contrato${slug ? `/${slug}` : ''}/index.html`,
      })),
      ...["", "how-e-leiloes-works", "property-auctions", "rural-land-auctions", "e-leiloes-registration", "auction-risks", "private-negotiation", "auction-purchase-costs", "e-leiloes-vs-tax-auctions", "car-auctions", "e-leiloes-guide", "auction-consulting", "about", "contact"].map((slug) => ({
        source: `/auctions-portugal${slug ? `/${slug}` : ''}`,
        destination: `/auctions-portugal${slug ? `/${slug}` : ''}/index.html`,
      })),
      ...['', 'e-leiloes-como-funciona', 'leiloes-imoveis', 'terrenos-rusticos', 'e-leiloes-registo', 'riscos-leiloes', 'negociacao-particular', 'custos-comprar-leilao', 'e-leiloes-ou-financas', 'leiloes-carros', 'guia-e-leiloes', 'consultoria-leiloes', 'sobre', 'contactos'].map((slug) => ({
        source: `/leiloes-portugal${slug ? `/${slug}` : ''}`,
        destination: `/leiloes-portugal${slug ? `/${slug}` : ''}/index.html`,
      })),
      {
        source: '/the-best-way-to-grow-in-life',
        destination: '/the-best-way-to-grow-in-life/index.html',
      },
      {
        source: '/a-melhor-forma-de-crescer-na-vida',
        destination: '/a-melhor-forma-de-crescer-na-vida/index.html',
      },
      { source: '/udemy-caption-kit', destination: '/udemy-caption-kit/index.html' },
      { source: '/udemy-caption-kit/en', destination: '/udemy-caption-kit/index.html' },
      {
        source: '/udemy-caption-kit/unsubscribe',
        destination: '/udemy-caption-kit/unsubscribe.html',
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/primeiro-contrato/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        source: '/auctions-portugal/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        source: '/leiloes-portugal/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        source: '/the-best-way-to-grow-in-life/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        source: '/a-melhor-forma-de-crescer-na-vida/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
      {
        source: '/udemy-caption-kit/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ]
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
