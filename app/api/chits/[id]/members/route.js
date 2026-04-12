import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Chit from '@/lib/models/Chit';
import Member from '@/lib/models/Member';
import Payment from '@/lib/models/Payment';
import Setting from '@/lib/models/Setting';
import { getCurrentUser, hasPermission, canAccessChit } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'super_admin' && !hasPermission(user, 'manage_members')) {
      return NextResponse.json({ success: false, message: 'You do not have permission to manage members' }, { status: 403 });
    }

    const body = await request.json();
    const { memberId } = body;

    if (!memberId) {
      return NextResponse.json({ success: false, message: 'memberId is required' }, { status: 400 });
    }

    await connectDB();

    const { id } = params;

    const chit = await Chit.findById(id);
    if (!chit) {
      return NextResponse.json({ success: false, message: 'Chit not found' }, { status: 404 });
    }

    if (!canAccessChit(user, chit)) {
      return NextResponse.json({ success: false, message: 'You do not manage this chit' }, { status: 403 });
    }

    if (chit.status !== 'active') {
      return NextResponse.json({ success: false, message: 'Cannot add members to a completed chit' }, { status: 400 });
    }

    const member = await Member.findById(memberId).lean();
    if (!member) {
      return NextResponse.json({ success: false, message: 'Member not found' }, { status: 404 });
    }

    const alreadyInChit = chit.members.some((m) => m.toString() === memberId);
    if (alreadyInChit) {
      return NextResponse.json({ success: false, message: 'Member is already in this chit' }, { status: 400 });
    }

    // Enforce chit's own maxMembers cap
    if (chit.maxMembers && chit.members.length >= chit.maxMembers) {
      return NextResponse.json(
        { success: false, message: `This chit has reached its member limit of ${chit.maxMembers}.` },
        { status: 400 }
      );
    }

    // Enforce max_chits_per_member limit
    const limitSetting = await Setting.findOne({ key: 'max_chits_per_member' }).lean();
    const limit = limitSetting?.value ?? 2;
    const activeChitCount = await Chit.countDocuments({ members: memberId, status: 'active' });
    if (activeChitCount >= limit) {
      return NextResponse.json(
        {
          success: false,
          message: `This member is already enrolled in ${activeChitCount} chit(s). The current limit is ${limit}.`,
        },
        { status: 400 }
      );
    }

    chit.members.push(memberId);
    await chit.save();

    const currentYear = new Date().getFullYear();
    const payments = Array.from({ length: chit.duration }, (_, i) => ({
      chit: chit._id,
      member: memberId,
      month: i + 1,
      year: currentYear,
      amount: chit.monthlyContribution,
      status: 'pending',
    }));

    await Payment.insertMany(payments, { ordered: false }).catch(() => {
      // Ignore duplicate key errors; new records are still inserted
    });

    const updated = await Chit.findById(id)
      .populate('members', 'name phone address.city')
      .populate('createdBy', 'name email')
      .lean();

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
