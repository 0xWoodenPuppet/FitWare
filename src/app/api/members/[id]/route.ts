import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import Member from '@/lib/models/Member';
import Subscription from '@/lib/models/Subscription';
import CheckIn from '@/lib/models/CheckIn';
import Payment from '@/lib/models/Payment';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    void request; // satisfy unused parameter lint

    await connectDB();

    const { id } = await params;

    const member = await Member.findById(id).lean();
    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Get subscriptions
    const subscriptions = await Subscription.find({ memberId: id })
      .populate('planId', 'name price durationDays')
      .sort({ createdAt: -1 })
      .lean();

    // Get recent check-ins (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const checkIns = await CheckIn.find({
      memberId: id,
      checkInAt: { $gte: thirtyDaysAgo },
    })
      .sort({ checkInAt: -1 })
      .lean();

    // Get payments
    const payments = await Payment.find({ memberId: id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return NextResponse.json({
      member,
      subscriptions,
      checkIns,
      payments,
    });
  } catch (error) {
    console.error('Error fetching member:', error);
    return NextResponse.json({ error: 'Failed to fetch member' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;
    const body = await request.json();

    const member = await Member.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    return NextResponse.json(member);
  } catch (error) {
    console.error('Error updating member:', error);
    return NextResponse.json({ error: 'Failed to update member' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    void request;

    await connectDB();

    const { id } = await params;

    const member = await Member.findByIdAndDelete(id);
    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Clean up related records
    await Promise.all([
      Subscription.deleteMany({ memberId: id }),
      CheckIn.deleteMany({ memberId: id }),
      Payment.deleteMany({ memberId: id }),
    ]);

    return NextResponse.json({ message: 'Member deleted successfully' });
  } catch (error) {
    console.error('Error deleting member:', error);
    return NextResponse.json({ error: 'Failed to delete member' }, { status: 500 });
  }
}
