import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Payment from '@/lib/models/Payment';
import { getCurrentUser, hasPermission } from '@/lib/auth';

export async function PUT(request, { params }) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'super_admin' && !hasPermission(user, 'record_payment')) {
      return NextResponse.json(
        { success: false, message: 'You do not have permission to record payments' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { status, amount, paidOn, notes, paymentMethod } = body;

    if (!status || !['paid', 'pending'].includes(status)) {
      return NextResponse.json(
        { success: false, message: "status must be 'paid' or 'pending'" },
        { status: 400 }
      );
    }

    const VALID_METHODS = ['upi', 'cash', 'bank_transfer', 'cheque'];

    if (status === 'paid') {
      if (!paymentMethod || !VALID_METHODS.includes(paymentMethod)) {
        return NextResponse.json(
          { success: false, message: 'Payment method is required when marking as paid. Choose: upi, cash, bank_transfer, cheque' },
          { status: 400 }
        );
      }
    }

    await connectDB();

    const { id } = params;

    const update =
      status === 'paid'
        ? {
            $set: {
              status: 'paid',
              paidOn: paidOn ? new Date(paidOn) : new Date(),
              paymentMethod,
              recordedBy: user.id,
              ...(amount !== undefined && { amount }),
              ...(notes !== undefined && { notes }),
            },
          }
        : {
            $set: { status: 'pending', paidOn: null, recordedBy: null },
            $unset: { paymentMethod: '' },
          };

    const payment = await Payment.findByIdAndUpdate(id, update, { new: true }).lean();

    if (!payment) {
      return NextResponse.json({ success: false, message: 'Payment not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: payment });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
