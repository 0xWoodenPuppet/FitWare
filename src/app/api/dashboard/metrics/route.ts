import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import Member from '@/lib/models/Member';
import CheckIn from '@/lib/models/CheckIn';
import Subscription from '@/lib/models/Subscription';
import Payment from '@/lib/models/Payment';
import Reminder from '@/lib/models/Reminder';
import mongoose from 'mongoose';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const gymId = new mongoose.Types.ObjectId(user.gymId);
    const now = new Date();

    // Today's range
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // This month's range
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // 7 days ago for lapse detection
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      totalActiveMembers,
      todayCheckIns,
      monthRevenue,
      allMembers,
      recentCheckIns,
      recentPayments,
      remindersWithRenewal,
      totalReminders,
    ] = await Promise.all([
      Member.countDocuments({ gymId: user.gymId, status: 'active' }),
      CheckIn.countDocuments({
        gymId: user.gymId,
        checkInAt: { $gte: todayStart, $lte: todayEnd },
      }),
      Payment.aggregate([
        {
          $match: {
            gymId: gymId,
            createdAt: { $gte: monthStart, $lte: monthEnd },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Member.find({ gymId: user.gymId, status: 'active' }).select('_id name phone').lean(),
      CheckIn.find({ gymId: user.gymId })
        .sort({ checkInAt: -1 })
        .limit(10)
        .lean(),
      Payment.find({ gymId: user.gymId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Reminder.countDocuments({ gymId: user.gymId, outcome: 'renewed' }),
      Reminder.countDocuments({ gymId: user.gymId, outcome: { $ne: 'pending' } }),
    ]);

    // Find lapsing members (no check-in in 7+ days)
    const memberIds = allMembers.map((m) => m._id);
    const recentActiveMembers = await CheckIn.distinct('memberId', {
      gymId: user.gymId,
      memberId: { $in: memberIds },
      checkInAt: { $gte: sevenDaysAgo },
    });

    const recentActiveSet = new Set(recentActiveMembers.map((id: mongoose.Types.ObjectId) => id.toString()));
    const lapsingMembers = allMembers.filter(
      (m) => !recentActiveSet.has(m._id.toString())
    );

    // Get last check-in dates for lapsing members
    const lapsingMemberIds = lapsingMembers.map((m) => m._id);
    const lastCheckIns = await CheckIn.aggregate([
      { $match: { memberId: { $in: lapsingMemberIds } } },
      { $sort: { checkInAt: -1 } },
      { $group: { _id: '$memberId', lastCheckIn: { $first: '$checkInAt' } } },
    ]);

    const lastCheckInMap: Record<string, Date> = {};
    for (const lc of lastCheckIns) {
      lastCheckInMap[lc._id.toString()] = lc.lastCheckIn;
    }

    const lapsingWithDates = lapsingMembers.map((m) => ({
      ...m,
      lastCheckIn: lastCheckInMap[m._id.toString()] || null,
      daysSinceLastVisit: lastCheckInMap[m._id.toString()]
        ? Math.floor(
            (now.getTime() - new Date(lastCheckInMap[m._id.toString()]).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : null,
    }));

    // Get member names for recent check-ins
    const checkInMemberIds = [...new Set(recentCheckIns.map((c) => c.memberId.toString()))];
    const paymentMemberIds = [...new Set(recentPayments.map((p) => p.memberId.toString()))];
    const allFeedMemberIds = [...new Set([...checkInMemberIds, ...paymentMemberIds])];
    const feedMembers = await Member.find({ _id: { $in: allFeedMemberIds } })
      .select('name')
      .lean();
    const feedMemberMap: Record<string, string> = {};
    for (const m of feedMembers) {
      feedMemberMap[m._id.toString()] = m.name;
    }

    // Build activity feed
    type ActivityItem = {
      type: 'checkin' | 'checkout' | 'payment';
      memberName: string;
      time: Date;
      amount?: number;
      method?: string;
    };

    const activity: ActivityItem[] = [
      ...recentCheckIns.map((c) => ({
        type: (c.checkOutAt ? 'checkout' : 'checkin') as 'checkin' | 'checkout',
        memberName: feedMemberMap[c.memberId.toString()] || 'Unknown',
        time: c.checkInAt,
      })),
      ...recentPayments.map((p) => ({
        type: 'payment' as const,
        memberName: feedMemberMap[p.memberId.toString()] || 'Unknown',
        time: p.createdAt,
        amount: p.amount,
        method: p.method,
      })),
    ]
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 10);

    // Expiring subscriptions (next 7 days)
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const expiringSubs = await Subscription.countDocuments({
      gymId: user.gymId,
      endDate: { $gte: now, $lte: sevenDaysFromNow },
      status: 'active',
    });

    return NextResponse.json({
      metrics: {
        totalActiveMembers,
        todayCheckIns,
        lapsingCount: lapsingMembers.length,
        renewalRate:
          totalReminders > 0
            ? Math.round((remindersWithRenewal / totalReminders) * 100)
            : 0,
        monthRevenue: monthRevenue[0]?.total || 0,
        expiringSubs,
      },
      lapsingMembers: lapsingWithDates.slice(0, 10),
      activity,
    });
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard metrics' },
      { status: 500 }
    );
  }
}
