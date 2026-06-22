import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import Member from '@/lib/models/Member';
import Subscription from '@/lib/models/Subscription';

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: Record<string, any> = { gymId: user.gymId };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [members, total] = await Promise.all([
      Member.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Member.countDocuments(query),
    ]);

    // Get active subscriptions for each member
    const memberIds = members.map((m) => m._id);
    const subscriptions = await Subscription.find({
      memberId: { $in: memberIds },
      status: { $in: ['active', 'expiring'] },
    })
      .populate('planId', 'name price durationDays')
      .lean();

    const subscriptionMap: Record<string, typeof subscriptions[0]> = {};
    for (const sub of subscriptions) {
      subscriptionMap[sub.memberId.toString()] = sub;
    }

    const membersWithSubs = members.map((m) => ({
      ...m,
      subscription: subscriptionMap[m._id.toString()] || null,
    }));

    return NextResponse.json({
      members: membersWithSubs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching members:', error);
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 });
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

    const member = await Member.create({
      ...body,
      gymId: user.gymId,
      joinDate: body.joinDate || new Date(),
    });

    // If a planId was provided, create a subscription
    if (body.planId) {
      const Plan = (await import('@/lib/models/Plan')).default;
      const plan = await Plan.findById(body.planId);
      if (plan) {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + plan.durationDays);

        await Subscription.create({
          memberId: member._id,
          planId: plan._id,
          gymId: user.gymId,
          startDate,
          endDate,
          status: 'active',
        });
      }
    }

    return NextResponse.json(member, { status: 201 });
  } catch (error) {
    console.error('Error creating member:', error);
    return NextResponse.json({ error: 'Failed to create member' }, { status: 500 });
  }
}
