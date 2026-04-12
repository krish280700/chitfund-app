import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/lib/models/User';
import { getCurrentUser, requireSuperAdmin } from '@/lib/auth';

const VALID_PERMISSIONS = ['create_chit', 'manage_members', 'record_payment'];

export async function PUT(request, { params }) {
  const user = getCurrentUser(request);
  try {
    requireSuperAdmin(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    const body = await request.json();
    const { permissions } = body;

    if (!Array.isArray(permissions) || !permissions.every((p) => VALID_PERMISSIONS.includes(p))) {
      return NextResponse.json(
        { success: false, message: `Permissions must be an array of: ${VALID_PERMISSIONS.join(', ')}` },
        { status: 400 }
      );
    }

    await connectDB();

    const { id } = params;
    const updated = await User.findByIdAndUpdate(id, { permissions }, { new: true }).lean();

    if (!updated) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
