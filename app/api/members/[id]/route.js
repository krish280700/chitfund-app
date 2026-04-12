import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Member from '@/lib/models/Member';
import Chit from '@/lib/models/Chit';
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
    const member = await Member.findById(id).lean();

    if (!member) {
      return NextResponse.json({ success: false, message: 'Member not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: member });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const user = getCurrentUser(request);
  try {
    checkAccess(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    const body = await request.json();
    const { name, phone, emergencyContact, address } = body;

    await connectDB();

    const { id } = params;
    const updated = await Member.findByIdAndUpdate(
      id,
      { name, phone, emergencyContact, address },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Member not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const user = getCurrentUser(request);
  try {
    checkAccess(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    await connectDB();

    const { id } = params;

    const activeChit = await Chit.findOne({ members: id, status: 'active' }).lean();
    if (activeChit) {
      return NextResponse.json(
        { success: false, message: 'Cannot delete member who is part of an active chit' },
        { status: 400 }
      );
    }

    const member = await Member.findByIdAndDelete(id);
    if (!member) {
      return NextResponse.json({ success: false, message: 'Member not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Member deleted' });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
