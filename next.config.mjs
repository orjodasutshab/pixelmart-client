const api = process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export default {
  async rewrites() {
    return ['/api/:path*', '/public-uploads/:path*', '/auth/callback', '/ws'].map((source) => ({
      source, destination: api + source,
    }));
  },
};
