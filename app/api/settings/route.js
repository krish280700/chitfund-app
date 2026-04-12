import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Setting from '@/lib/models/Setting';
import { getCurrentUser, requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    try { requireSuperAdmin(user); } catch (e) {
      return NextResponse.json({ success: false, message: e.message }, { status: e.status });
    }

    await connectDB();

    const settings = await Setting.find().lean();
    const data = Object.fromEntries(settings.map((s) => [s.key, s.value]));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    try { requireSuperAdmin(user); } catch (e) {
      return NextResponse.json({ success: false, message: e.message }, { status: e.status });
    }

    const body = await request.json();
    const { key, value } = body;

    if (!key || value === undefined || value === null) {
      return NextResponse.json({ success: false, message: 'key and value are required' }, { status: 400 });
    }

    await connectDB();

    const setting = await Setting.findOneAndUpdate(
      { key },
      { value, updatedBy: user.id },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json({ success: true, data: setting });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
