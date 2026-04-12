import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/lib/models/User';
import { getCurrentUser, requireSuperAdmin } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function GET(request) {
  const user = getCurrentUser(request);
  try {
    requireSuperAdmin(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    await connectDB();
    const users = await User.find({ role: 'admin' })
      .populate('createdBy', 'name')
      .lean();

    return NextResponse.json({ success: true, data: users });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = getCurrentUser(request);
  try {
    requireSuperAdmin(user);
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }

  try {
    const body = await request.json();
    const { name, email, password, role, permissions } = body;

    if (!name || !email || !password || !role || !permissions) {
      return NextResponse.json({ success: false, message: 'All fields are required' }, { status: 400 });
    }

    await connectDB();

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return NextResponse.json({ success: false, message: 'Email already taken' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      permissions,
      createdBy: user.id,
    });

    const { password: _pw, ...userWithoutPassword } = newUser.toObject();

    return NextResponse.json({ success: true, data: userWithoutPassword }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
