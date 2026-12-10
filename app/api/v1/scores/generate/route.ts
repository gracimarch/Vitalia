import { NextResponse } from 'next/server';
import {
  generatePersonalizedPlan,
  type PlanEngagementSignals,
} from '@/lib/plan-engine';
import type { UserProfile } from '@/lib/user-profile';

interface GenerateRequestBody {
  uid?: unknown;
  profile?: UserProfile | null;
  engagement?: PlanEngagementSignals;
  rotationKey?: string;
  rotationStep?: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as GenerateRequestBody;
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';

    if (!uid) {
      return NextResponse.json(
        { error: 'Se requiere un identificador de usuario (uid).' },
        { status: 400 },
      );
    }

    const rotationStep =
      typeof body.rotationStep === 'number' && Number.isFinite(body.rotationStep)
        ? Math.max(0, Math.floor(body.rotationStep))
        : 0;

    const plan = generatePersonalizedPlan({
      uid,
      profile: body.profile ?? null,
      engagement: body.engagement ?? {},
      rotationKey: typeof body.rotationKey === 'string' ? body.rotationKey : undefined,
      rotationStep,
    });

    return NextResponse.json({
      ok: true,
      uid,
      ...plan,
    });
  } catch (error) {
    console.error('[API /api/v1/scores/generate] Error:', error);
    return NextResponse.json(
      { error: 'No pudimos generar tu plan personalizado en este momento.' },
      { status: 500 },
    );
  }
}
