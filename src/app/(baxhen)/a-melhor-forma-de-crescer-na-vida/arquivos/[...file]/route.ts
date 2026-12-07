export function GET() {
  return new Response(
    'Os arquivos agora ficam na Whop. Acesse gratuitamente em https://www.baxhen.com/a-melhor-forma-de-crescer-na-vida/acesso',
    {
      status: 410,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex',
      },
    },
  )
}
