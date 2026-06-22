import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import Payment from '@/lib/models/Payment';
import Member from '@/lib/models/Member';

function generateReceiptNumber(): string {
  const date = new Date();
  const prefix = 'FW';
  const dateStr = date.toISOString().slice(2, 10).replace(/-/g, '');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${dateStr}-${random}`;
}

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const memberId = searchParams.get('memberId');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: Record<string, any> = { gymId: user.gymId };
    if (memberId) query.memberId = memberId;

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Payment.countDocuments(query),
    ]);

    // Get member names
    const memberIds = [...new Set(payments.map((p) => p.memberId.toString()))];
    const members = await Member.find({ _id: { $in: memberIds } })
      .select('name phone')
      .lean();

    const memberMap: Record<string, { name: string; phone: string }> = {};
    for (const m of members) {
      memberMap[m._id.toString()] = { name: m.name, phone: m.phone };
    }

    const paymentsWithMembers = payments.map((p) => ({
      ...p,
      member: memberMap[p.memberId.toString()] || null,
    }));

    return NextResponse.json({
      payments: paymentsWithMembers,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json({ error: 'Failed to fetch payments' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const body = await request.json();

    const payment = await Payment.create({
      ...body,
      gymId: user.gymId,
      recordedBy: user.id,
      receiptNumber: generateReceiptNumber(),
    });

    return NextResponse.json(payment, { status: 201 });
  } catch (error) {
    console.error('Error creating payment:', error);
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 });
  }
}
