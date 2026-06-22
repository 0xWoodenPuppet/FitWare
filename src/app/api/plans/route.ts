import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import Plan from '@/lib/models/Plan';
import Subscription from '@/lib/models/Subscription';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const plans = await Plan.find({ gymId: user.gymId }).sort({ createdAt: -1 }).lean();

    // Get active member counts for each plan
    const planIds = plans.map((p) => p._id);
    const activeCounts = await Subscription.aggregate([
      {
        $match: {
          planId: { $in: planIds },
          status: { $in: ['active', 'expiring'] },
        },
      },
      { $group: { _id: '$planId', count: { $sum: 1 } } },
    ]);

    const countMap: Record<string, number> = {};
    for (const c of activeCounts) {
      countMap[c._id.toString()] = c.count;
    }

    const plansWithCounts = plans.map((p) => ({
      ...p,
      activeMembers: countMap[p._id.toString()] || 0,
    }));

    return NextResponse.json(plansWithCounts);
  } catch (error) {
    console.error('Error fetching plans:', error);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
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

    const plan = await Plan.create({ ...body, gymId: user.gymId });
    return NextResponse.json(plan, { status: 201 });
  } catch (error) {
    console.error('Error creating plan:', error);
    return NextResponse.json({ error: 'Failed to create plan' }, { status: 500 });
  }
}
