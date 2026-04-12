import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Member from '@/lib/models/Member';
import { getCurrentUser, hasPermission } from '@/lib/auth';

function checkAccess(user) {
  if (user?.role === 'super_admin') return;
  if (hasPermission(user, 'manage_members')) return;
  throw { status: 403, message: 'You do not have permission to manage members' };
}

export async function GET(request) {
  const user = getCurrentUser(request);
  try {
    checkAccess(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    await connectDB();

    const query = search
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { phone: { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const members = await Member.find(query).sort({ createdAt: -1 }).lean();

    return NextResponse.json({ success: true, data: members });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = getCurrentUser(request);
  try {
    checkAccess(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    const body = await request.json();
    const { name, phone, emergencyContact, address } = body;

    if (!name || !phone) {
      return NextResponse.json({ success: false, message: 'Name and phone are required' }, { status: 400 });
    }

    await connectDB();

    const member = await Member.create({
      name,
      phone,
      emergencyContact,
      address,
      createdBy: user.id,
    });

    return NextResponse.json({ success: true, data: member }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
