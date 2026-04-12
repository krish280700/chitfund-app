import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Chit from '@/lib/models/Chit';
import Payment from '@/lib/models/Payment';
import { getCurrentUser, hasPermission, canAccessChit } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (
      user.role !== 'super_admin' &&
      !hasPermission(user, 'record_payment') &&
      !hasPermission(user, 'manage_members')
    ) {
      return NextResponse.json(
        { success: false, message: 'You do not have permission to view payments' },
        { status: 403 }
      );
    }

    await connectDB();

    const { id } = params;

    const chit = await Chit.findById(id).populate('members', 'name phone').lean();
    if (!chit) {
      return NextResponse.json({ success: false, message: 'Chit not found' }, { status: 404 });
    }

    if (!canAccessChit(user, chit)) {
      return NextResponse.json({ success: false, message: 'You do not manage this chit' }, { status: 403 });
    }

    const allPayments = await Payment.find({ chit: id })
      .populate('member', 'name phone')
      .lean();

    const months = Array.from({ length: chit.duration }, (_, i) => i + 1);

    const payments = {};
    for (const payment of allPayments) {
      const memberId = payment.member._id.toString();
      if (!payments[memberId]) payments[memberId] = {};
      payments[memberId][payment.month] = {
        _id: payment._id,
        status: payment.status,
        amount: payment.amount,
        paidOn: payment.paidOn,
        notes: payment.notes,
        recordedBy: payment.recordedBy,
      };
    }

    const members = chit.members.map(({ _id, name, phone }) => ({ _id, name, phone }));

    return NextResponse.json({ success: true, data: { members, months, payments } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
