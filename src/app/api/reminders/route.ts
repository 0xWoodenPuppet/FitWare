import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import Reminder from '@/lib/models/Reminder';
import Member from '@/lib/models/Member';
import Subscription from '@/lib/models/Subscription';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    // Get members with expiring subscriptions (next 14 days)
    const now = new Date();
    const fourteenDaysFromNow = new Date(now);
    fourteenDaysFromNow.setDate(fourteenDaysFromNow.getDate() + 14);

    const expiringSubs = await Subscription.find({
      gymId: user.gymId,
      endDate: { $gte: now, $lte: fourteenDaysFromNow },
      status: { $in: ['active', 'expiring'] },
    })
      .populate('memberId', 'name phone email status')
      .populate('planId', 'name price')
      .sort({ endDate: 1 })
      .lean();

    // Get reminder history
    const reminders = await Reminder.find({ gymId: user.gymId })
      .sort({ sentAt: -1 })
      .limit(50)
      .lean();

    // Get member names for reminders
    const reminderMemberIds = [...new Set(reminders.map((r) => r.memberId.toString()))];
    const reminderMembers = await Member.find({ _id: { $in: reminderMemberIds } })
      .select('name phone')
      .lean();
    const memberMap: Record<string, { name: string; phone: string }> = {};
    for (const m of reminderMembers) {
      memberMap[m._id.toString()] = { name: m.name, phone: m.phone };
    }

    const remindersWithMembers = reminders.map((r) => ({
      ...r,
      member: memberMap[r.memberId.toString()] || null,
    }));

    return NextResponse.json({
      expiring: expiringSubs,
      reminders: remindersWithMembers,
    });
  } catch (error) {
    console.error('Error fetching reminders:', error);
    return NextResponse.json({ error: 'Failed to fetch reminders' }, { status: 500 });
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

    const reminder = await Reminder.create({
      memberId: body.memberId,
      gymId: user.gymId,
      type: body.type || 'manual',
      channel: body.channel || 'call',
      outcome: body.outcome || 'pending',
      notes: body.notes || '',
      sentBy: user.id,
    });

    return NextResponse.json(reminder, { status: 201 });
  } catch (error) {
    console.error('Error creating reminder:', error);
    return NextResponse.json({ error: 'Failed to create reminder' }, { status: 500 });
  }
}
