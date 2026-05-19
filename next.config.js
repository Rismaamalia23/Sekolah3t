// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
    async headers() {
        return [
            {
                // Apply to all routes
                source: '/(.*)',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value:
                            "default-src 'self'; " +
                            "script-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com https://app.midtrans.com 'unsafe-eval'; " +
                            "style-src 'self' 'unsafe-inline'; " +
                            "img-src 'self' data: https: blob: http://localhost:5000; " +
                            "font-src 'self'; " +
                            "connect-src 'self' http://localhost:5000 https://app.sandbox.midtrans.com https://app.midtrans.com; " +
                            "frame-src https://app.sandbox.midtrans.com https://app.midtrans.com; " +
                            "object-src 'none'; " +
                            "base-uri 'self'; " +
                            "form-action 'self';"
                    }
                ]
            }
        ];
    }
};

module.exports = nextConfig;
