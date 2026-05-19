import { NextResponse } from 'next/server';

/**
 * Next.js Payment API Route
 * This route acts as a bridge/proxy to the Express backend.
 * This ensures that:
 * 1. Port 5000 CORS issues are avoided in frontend.
 * 2. Business logic (DB saving, status updates) remains centralized in the Express backend.
 * 3. Midtrans integration is consistent.
 */
export async function POST(request: Request) {
    try {
        const body = await request.json();

        // Define Backend URL (usually port 5000)
        // In local development, it's localhost:5000. 
        // In production, this can be an environment variable.
        const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000/api';

        console.log(`[API/Payment] Proxying donation request to backend: ${BACKEND_API_URL}/midtrans/create-transaction`);

        // Forward request to Express Backend
        const response = await fetch(`${BACKEND_API_URL}/midtrans/create-transaction`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(body),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('[API/Payment] Backend Error:', data);
            return NextResponse.json(
                {
                    message: data.message || 'Gagal membuat transaksi di backend',
                    details: data.error || data.details || 'Unknown error',
                    backend_response: data
                },
                { status: response.status }
            );
        }

        // Return the successful response (Snap token etc.)
        return NextResponse.json(data);

    } catch (error: any) {
        console.error('[API/Payment] Proxy Internal Error:', error);
        return NextResponse.json(
            { message: 'Terjadi kesalahan internal pada API Proxy', details: error.message },
            { status: 500 }
        );
    }
}
