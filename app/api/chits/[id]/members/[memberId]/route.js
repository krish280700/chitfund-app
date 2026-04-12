import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Chit from '@/lib/models/Chit';
import Payment from '@/lib/models/Payment';
import { getCurrentUser, hasPermission, canAccessChit } from '@/lib/auth';

export async function DELETE(request, { params }) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'super_admin' && !hasPermission(user, 'manage_members')) {
      return NextResponse.json({ success: false, message: 'You do not have permission to manage members' }, { status: 403 });
    }

    await connectDB();

    const { id, memberId } = params;

    const chit = await Chit.findById(id).lean();
    if (!chit) {
      return NextResponse.json({ success: false, message: 'Chit not found' }, { status: 404 });
    }

    if (!canAccessChit(user, chit)) {
      return NextResponse.json({ success: false, message: 'You do not manage this chit' }, { status: 403 });
    }

    const paidPayment = await Payment.findOne({ chit: id, member: memberId, status: 'paid' }).lean();
    if (paidPayment) {
      return NextResponse.json(
        { success: false, message: 'Cannot remove member with recorded payments' },
        { status: 400 }
      );
    }

    await Promise.all([
      Chit.findByIdAndUpdate(id, { $pull: { members: memberId } }),
      Payment.deleteMany({ chit: id, member: memberId, status: 'pending' }),
    ]);

    return NextResponse.json({ success: true, message: 'Member removed from chit' });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
