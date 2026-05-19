import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const orderId = searchParams.get('orderId');

        if (!orderId) {
            return NextResponse.json({ message: 'OrderId required' }, { status: 400 });
        }

        const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000/api';

        console.log(`[API/Payment/Verify] Verifying status for: ${orderId}`);

        const response = await fetch(`${BACKEND_API_URL}/midtrans/status/${orderId}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        });

        const data = await response.json();
        return NextResponse.json(data);

    } catch (error: any) {
        console.error('[API/Payment/Verify] Internal Error:', error);
        return NextResponse.json(
            { message: 'Terjadi kesalahan internal pada verify proxy', details: error.message },
            { status: 500 }
        );
    }
}
