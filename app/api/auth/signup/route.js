import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/lib/models/User';
import { signToken } from '@/lib/auth';
import bcrypt from 'bcryptjs';

const VALID_PERMISSIONS = ['create_chit', 'manage_members', 'record_payment'];

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, password, role, permissions = [] } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json({ success: false, message: 'Name, email, password, and role are required' }, { status: 400 });
    }

    if (!['super_admin', 'admin'].includes(role)) {
      return NextResponse.json({ success: false, message: 'Role must be super_admin or admin' }, { status: 400 });
    }

    if (role === 'admin' && !permissions.every((p) => VALID_PERMISSIONS.includes(p))) {
      return NextResponse.json(
        { success: false, message: `Invalid permissions. Allowed: ${VALID_PERMISSIONS.join(', ')}` },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return NextResponse.json({ success: false, message: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role,
      permissions: role === 'super_admin' ? [] : permissions,
    });

    const token = signToken({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: user.permissions,
    });

    const response = NextResponse.json(
      { success: true, data: { id: user._id, name: user.name, email: user.email, role: user.role, permissions: user.permissions } },
      { status: 201 }
    );

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
