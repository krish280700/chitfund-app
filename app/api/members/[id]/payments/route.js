import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Payment from '@/lib/models/Payment';
import { getCurrentUser, hasPermission } from '@/lib/auth';

function checkAccess(user) {
  if (user?.role === 'super_admin') return;
  if (hasPermission(user, 'manage_members')) return;
  throw { status: 403, message: 'You do not have permission to manage members' };
}

export async function GET(request, { params }) {
  const user = getCurrentUser(request);
  try {
    checkAccess(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    await connectDB();

    const { id } = params;

    const payments = await Payment.find({ member: id })
      .populate('chit', 'name chitValue duration')
      .sort({ chit: 1, month: 1 })
      .lean();

    const chitMap = new Map();
    for (const payment of payments) {
      const chitId = payment.chit._id.toString();
      if (!chitMap.has(chitId)) {
        chitMap.set(chitId, { chit: payment.chit, payments: [] });
      }
      const { chit: _chit, ...paymentData } = payment;
      chitMap.get(chitId).payments.push(paymentData);
    }

    return NextResponse.json({ success: true, data: Array.from(chitMap.values()) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
