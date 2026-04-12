import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/lib/models/User';
import { getCurrentUser, requireSuperAdmin } from '@/lib/auth';

export async function DELETE(request, { params }) {
  const user = getCurrentUser(request);
  try {
    requireSuperAdmin(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    const { id } = params;

    if (id === user.id) {
      return NextResponse.json({ success: false, message: 'Cannot delete your own account' }, { status: 400 });
    }

    await connectDB();
    await User.findByIdAndDelete(id);

    return NextResponse.json({ success: true, message: 'User deleted' });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
