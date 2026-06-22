import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import CheckIn from '@/lib/models/CheckIn';
import Member from '@/lib/models/Member';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { memberId } = await request.json();

    if (!memberId) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    // Check if member is already checked in today (no checkout)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingCheckIn = await CheckIn.findOne({
      memberId: memberId,
      gymId: user.gymId,
      checkInAt: { $gte: today, $lt: tomorrow },
      checkOutAt: null,
    });

    if (existingCheckIn) {
      // Check out
      existingCheckIn.checkOutAt = new Date();
      await existingCheckIn.save();
      return NextResponse.json({
        action: 'checkout',
        checkIn: existingCheckIn,
      });
    }

    // Check in
    const checkIn = await CheckIn.create({
      memberId: memberId,
      gymId: user.gymId,
      checkInAt: new Date(),
    });

    return NextResponse.json({ action: 'checkin', checkIn }, { status: 201 });
  } catch (error) {
    console.error('Error processing check-in:', error);
    return NextResponse.json({ error: 'Failed to process check-in' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const checkIns = await CheckIn.find({
      gymId: user.gymId,
      checkInAt: { $gte: dayStart, $lte: dayEnd },
    })
      .sort({ checkInAt: -1 })
      .lean();

    // Get member details for check-ins
    const memberIds = [...new Set(checkIns.map((c) => c.memberId.toString()))];
    const members = await Member.find({ _id: { $in: memberIds } })
      .select('name phone status')
      .lean();

    const memberMap: Record<string, { name: string; phone: string; status: string }> = {};
    for (const m of members) {
      memberMap[m._id.toString()] = { name: m.name, phone: m.phone, status: m.status };
    }

    const checkInsWithMembers = checkIns.map((c) => ({
      ...c,
      member: memberMap[c.memberId.toString()] || null,
    }));

    return NextResponse.json(checkInsWithMembers);
  } catch (error) {
    console.error('Error fetching check-ins:', error);
    return NextResponse.json({ error: 'Failed to fetch check-ins' }, { status: 500 });
  }
}
