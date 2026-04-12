import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

export async function GET(request) {
  try {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json({ success: true, data: null });
    }

    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);

    return NextResponse.json({ success: true, data: payload });
  } catch {
    // Token invalid or expired — treat as unauthenticated
    return NextResponse.json({ success: true, data: null });
  }
}
