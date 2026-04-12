import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Chit from '@/lib/models/Chit';
import { getCurrentUser, hasPermission } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const query = user.role === 'super_admin' ? {} : { createdBy: user.id };

    const chits = await Chit.find(query)
      .populate('createdBy', 'name email')
      .lean();

    const data = chits.map(({ members, ...chit }) => ({
      ...chit,
      membersCount: members.length,
      managedBy: chit.createdBy ?? null,
    }));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'super_admin' && !hasPermission(user, 'create_chit')) {
      return NextResponse.json({ success: false, message: 'You do not have permission to create chits' }, { status: 403 });
    }

    const body = await request.json();
    const { name, chitValue, duration, maxMembers, managedBy } = body;

    if (!name || !chitValue || !duration) {
      return NextResponse.json({ success: false, message: 'name, chitValue, and duration are required' }, { status: 400 });
    }
    if (chitValue <= 0) {
      return NextResponse.json({ success: false, message: 'chitValue must be greater than 0' }, { status: 400 });
    }
    if (duration <= 0) {
      return NextResponse.json({ success: false, message: 'duration must be greater than 0' }, { status: 400 });
    }
    if (maxMembers !== undefined && maxMembers < 1) {
      return NextResponse.json({ success: false, message: 'maxMembers must be at least 1' }, { status: 400 });
    }

    // Super Admin can assign the chit to any admin; otherwise defaults to self
    const owner = user.role === 'super_admin' && managedBy ? managedBy : user.id;

    await connectDB();

    const monthlyContribution = chitValue / duration;

    const chit = await Chit.create({
      name,
      chitValue,
      duration,
      monthlyContribution,
      ...(maxMembers ? { maxMembers } : {}),
      createdBy: owner,
      members: [],
    });

    return NextResponse.json({ success: true, data: chit }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
