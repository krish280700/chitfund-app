import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Chit from '@/lib/models/Chit';
import { getCurrentUser, canAccessChit } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = params;
    const chit = await Chit.findById(id)
      .populate('members', 'name phone address.city')
      .populate('createdBy', 'name email')
      .lean();

    if (!chit) {
      return NextResponse.json({ success: false, message: 'Chit not found' }, { status: 404 });
    }

    if (!canAccessChit(user, chit)) {
      return NextResponse.json({ success: false, message: 'You do not manage this chit' }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: chit });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
