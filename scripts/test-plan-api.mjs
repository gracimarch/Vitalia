#!/usr/bin/env node
/**
 * Parallel API test & comparison suite for POST /api/v1/scores/generate.
 * Tests structured onboarding profiles, legacy Firebase backward compatibility,
 * metadata-driven matching, explainability (`matchReasons`), consistency, rotation, and edge cases.
 * Does NOT read or write any Firebase/Firestore data.
 */

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3199';
const ENDPOINT = `${BASE_URL}/api/v1/scores/generate`;

const TEST_CASES = [
  {
    id: 'wheelchair-vegan-calm',
    label: 'Silla de ruedas + Vegana + Estrés alto (Nuevo onboarding)',
    body: {
      uid: 'test-wheelchair-vegan',
      rotationKey: '2026-W50',
      profile: {
        age: 34,
        mobilityNeeds: ['seated_wheelchair'],
        physicalActivity: 'En transición',
        sessionDurationPref: 'short',
        workoutEnvironment: ['chair_adapted'],
        dietType: 'vegan',
        dietaryRestrictions: ['none'],
        objetivos: ['reduce_stress', 'physical_strength'],
        obstaculos: ['lack_of_guidance'],
        stressLevel: 'high',
        energyLevel: 'variable',
        peakMoment: 'midday',
        sleepChallenges: ['none'],
        meditationExperience: 'beginner',
        emotionalNeeds: ['calm_anxiety', 'release_tension'],
        contentInterests: ['movement', 'nutrition'],
        lifestyleTags: ['balance_calm'],
        cookingTimePref: 'minimal',
      },
    },
    expect: {
      workload: 'suave',
      mustInclude: {
        rutinas: ['fuerza-silla-de-ruedas'],
        planes_alimenticios: ['express-vegetariana', 'plan-estabilidad-energetica'],
        articulos: ['actividad-fisica-facil', 'nutricion-discapacidad'],
      },
      mustExclude: {
        rutinas: ['calistenia-outdoor-fuerza', 'fuerza-inferior-gluteos-casa'],
      },
    },
  },
  {
    id: 'busy-lactose-sleep',
    label: 'Agenda ajustada + Sin lactosa + Insomnio (Nuevo onboarding)',
    body: {
      uid: 'test-busy-lactose',
      rotationKey: '2026-W50',
      profile: {
        age: 29,
        mobilityNeeds: ['back_posture'],
        physicalActivity: 'Moderado',
        sessionDurationPref: 'short',
        workoutEnvironment: ['home_no_gear'],
        dietType: 'omnivore',
        dietaryRestrictions: ['lactose_free'],
        objetivos: ['improve_sleep', 'focus_productivity'],
        obstaculos: ['lack_of_time'],
        stressLevel: 'high',
        energyLevel: 'variable',
        peakMoment: 'evening',
        sleepChallenges: ['trouble_falling_asleep', 'waking_up'],
        meditationExperience: 'beginner',
        emotionalNeeds: ['calm_anxiety'],
        contentInterests: ['productivity', 'mental_health'],
        lifestyleTags: ['work_study_intense'],
        cookingTimePref: 'minimal',
      },
    },
    expect: {
      workload: 'suave',
      mustInclude: {
        rutinas: ['movilidad-suave-antes-de-dormir'],
        meditaciones: ['dormir'],
        planes_alimenticios: ['sin-lacteos', 'fin-de-semana-sin-lacteos'],
      },
    },
  },
  {
    id: 'active-outdoor-prog',
    label: 'Activo + Outdoor + Progresivo (8 sesiones)',
    body: {
      uid: 'test-active-outdoor',
      rotationKey: '2026-W50',
      profile: {
        age: 27,
        mobilityNeeds: ['none'],
        physicalActivity: 'Activo',
        sessionDurationPref: 'long',
        workoutEnvironment: ['outdoor', 'home_no_gear'],
        dietType: 'omnivore',
        dietaryRestrictions: ['none'],
        objetivos: ['physical_strength', 'more_energy'],
        obstaculos: ['perfectionism'],
        stressLevel: 'low',
        energyLevel: 'steady',
        peakMoment: 'morning',
        sleepChallenges: ['none'],
        meditationExperience: 'regular',
        emotionalNeeds: ['mood_boost'],
        contentInterests: ['nutrition', 'movement'],
        lifestyleTags: ['active_movement'],
        cookingTimePref: 'enjoy_cooking',
      },
      engagement: {
        sesionesTotales: 8,
        diasActivos: ['2026-12-01', '2026-12-03', '2026-12-05'],
      },
    },
    expect: {
      workload: 'progresivo',
      mustInclude: {
        rutinas: ['calistenia-outdoor-fuerza'],
        planes_alimenticios: ['plan-entrenamiento-recuperacion'],
      },
    },
  },
  {
    id: 'older-joints-gluten',
    label: 'Adulto mayor (68) + Cuidado articular + Sin gluten',
    body: {
      uid: 'test-older-joints',
      rotationKey: '2026-W50',
      profile: {
        age: 68,
        mobilityNeeds: ['low_impact_joints', 'gentle_pace'],
        physicalActivity: 'Sedentario',
        sessionDurationPref: 'medium',
        workoutEnvironment: ['home_no_gear', 'chair_adapted'],
        dietType: 'flexitarian',
        dietaryRestrictions: ['gluten_free'],
        objetivos: ['spiritual_connection', 'improve_sleep'],
        obstaculos: ['fatigue'],
        stressLevel: 'low',
        energyLevel: 'low',
        peakMoment: 'morning',
        sleepChallenges: ['unrested'],
        meditationExperience: 'occasional',
        emotionalNeeds: ['self_compassion'],
        contentInterests: ['mental_health'],
        lifestyleTags: ['spiritual'],
        cookingTimePref: 'moderate',
      },
    },
    expect: {
      workload: 'suave',
      mustInclude: {
        rutinas: ['movilidad-fuerza-suave-adultos-mayores'],
        planes_alimenticios: ['fin-de-semana-sin-lacteos', 'plan-estabilidad-energetica'],
        articulos: ['mente-activa'],
      },
      mustExclude: {
        rutinas: ['calistenia-outdoor-fuerza', 'fuerza-inferior-gluteos-casa'],
      },
    },
  },
  {
    id: 'legacy-firebase-doc',
    label: 'Compatibilidad legacy Firebase (disability/diet/stress)',
    body: {
      uid: 'test-legacy-user',
      rotationKey: '2026-W50',
      profile: {
        disability: 'Sí',
        physicalActivity: 'En transición',
        diet: 'Vegetariana',
        restrictions: ['Intolerancia a la lactosa'],
        objetivos: ['Reducir el estrés', 'Mejorar el sueño'],
        obstaculos: ['Falta de tiempo'],
        sleepQuality: 'Duermo menos de 5 horas por noche',
        stress: 'Alto',
        dailyRoutine: 'Soy una persona ocupada con un horario ajustado',
        lifestyle: 'Soy una persona enfocada en un estilo de vida ecológico',
      },
    },
    expect: {
      workload: 'suave',
      mustInclude: {
        meditaciones: ['dormir'],
        planes_alimenticios: ['express-vegetariana', 'fin-de-semana-sin-lacteos'],
      },
    },
  },
  {
    id: 'optional-skipped-minimal',
    label: 'Paso opcional omitido (solo campos esenciales)',
    body: {
      uid: 'test-minimal-essential',
      rotationKey: '2026-W50',
      profile: {
        age: 24,
        mobilityNeeds: ['none'],
        physicalActivity: 'Moderado',
        sessionDurationPref: 'medium',
        dietType: 'pescatarian',
        dietaryRestrictions: ['none'],
        objetivos: ['more_energy', 'mindful_eating'],
        stressLevel: 'moderate',
      },
    },
    expect: {
      workload: 'equilibrado',
    },
  },
  {
    id: 'edge-empty-profile',
    label: 'Edge: Perfil vacío',
    body: {
      uid: 'test-edge-empty',
      rotationKey: '2026-W50',
      profile: {},
    },
    expect: {
      workload: 'equilibrado',
    },
  },
];

async function postGenerate(body) {
  const start = performance.now();
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
  const json = await res.json().catch(() => ({}));
  return { status: res.status, elapsedMs, json };
}

function hasDuplicates(arr) {
  return new Set(arr).size !== arr.length;
}

function overlapCount(a, b) {
  const setB = new Set(b);
  return a.filter((x) => setB.has(x)).length;
}

async function main() {
  console.log(`Testing ${ENDPOINT} in parallel...\n`);

  const [
    mainResults,
    missingUidRes,
    consistencyRes,
    nextWeekRes,
    completedCooldownRes,
  ] = await Promise.all([
    Promise.all(TEST_CASES.map((tc) => postGenerate(tc.body))),
    postGenerate({}),
    postGenerate(TEST_CASES[1].body),
    postGenerate({ ...TEST_CASES[1].body, rotationKey: '2026-W51' }),
    postGenerate({
      ...TEST_CASES[1].body,
      engagement: {
        completedRoutines: ['movilidad-suave-antes-de-dormir'],
        completedMeditations: ['tension'],
      },
    }),
  ]);

  const failures = [];
  const categories = ['rutinas', 'meditaciones', 'planes_alimenticios', 'articulos'];

  console.log('=== 1. PER-PROFILE RESULTS & EXPLAINABILITY ===');
  TEST_CASES.forEach((tc, idx) => {
    const r = mainResults[idx];
    const d = r.json;
    const counts = categories.map((c) => (Array.isArray(d[c]) ? d[c].length : 0));
    const dupes = categories.some((c) => hasDuplicates(d[c] || []));
    const hasReasons =
      d.matchReasons &&
      categories.every((c) => (d[c] || []).every((id) => Boolean(d.matchReasons[id])));

    if (r.status !== 200 || !d.ok) failures.push(`${tc.id}: HTTP ${r.status}`);
    if (counts.some((n) => n !== 4)) failures.push(`${tc.id}: expected [4,4,4,4], got ${JSON.stringify(counts)}`);
    if (dupes) failures.push(`${tc.id}: duplicate items detected`);
    if (!hasReasons) failures.push(`${tc.id}: missing matchReasons for some items`);

    if (tc.expect?.workload && d.workloadLevel !== tc.expect.workload) {
      failures.push(`${tc.id}: expected workload=${tc.expect.workload}, got ${d.workloadLevel}`);
    }
    for (const [cat, expectedItems] of Object.entries(tc.expect?.mustInclude || {})) {
      for (const item of expectedItems) {
        if (!(d[cat] || []).includes(item)) {
          failures.push(`${tc.id}: ${cat} missing expected '${item}'`);
        }
      }
    }
    for (const [cat, excludedItems] of Object.entries(tc.expect?.mustExclude || {})) {
      for (const item of excludedItems) {
        if ((d[cat] || []).includes(item)) {
          failures.push(`${tc.id}: ${cat} included excluded '${item}'`);
        }
      }
    }

    console.log(`\n[${tc.id}] ${tc.label}`);
    console.log(`  status=${r.status} | time=${r.elapsedMs}ms | counts=${counts.join('/')} | workload=${d.workloadLevel} | reasons=${hasReasons}`);
    for (const cat of categories) {
      console.log(`  ${cat.padEnd(20)}: ${(d[cat] || []).join(', ')}`);
    }
  });

  console.log('\n=== 2. EDGE CASES, CONSISTENCY & ROTATION ===');
  console.log(`Missing uid -> HTTP ${missingUidRes.status} (${missingUidRes.elapsedMs}ms)`);
  if (missingUidRes.status !== 400) failures.push(`missing-uid: expected 400, got ${missingUidRes.status}`);

  const baseBusy = mainResults[1].json;
  const isConsistent = categories.every(
    (c) => JSON.stringify(baseBusy[c]) === JSON.stringify(consistencyRes.json[c]),
  );
  console.log(`Same-week consistency: ${isConsistent ? 'PASS' : 'FAIL'}`);
  if (!isConsistent) failures.push('consistency-check: two identical calls diverged');

  const weekDiffs = categories.map(
    (c) => `${c}:${4 - overlapCount(baseBusy[c], nextWeekRes.json[c])} changed`,
  );
  console.log(`Week-to-week rotation (W50 -> W51): ${weekDiffs.join(' | ')}`);

  const cooldownDiffs = categories.map(
    (c) => `${c}:${4 - overlapCount(baseBusy[c], completedCooldownRes.json[c])} changed`,
  );
  console.log(`Completion cooldown adaptation: ${cooldownDiffs.join(' | ')}`);

  console.log('\n=== 3. CROSS-PROFILE VARIETY (6 CONTRASTING PERSONAS) ===');
  const personaResults = mainResults.slice(0, 6).map((r) => r.json);
  for (const cat of categories) {
    const all = personaResults.flatMap((d) => d[cat] || []);
    const unique = new Set(all);
    console.log(`  ${cat.padEnd(20)}: ${unique.size}/24 slots unique`);
  }

  const times = [...mainResults, missingUidRes, consistencyRes, nextWeekRes, completedCooldownRes].map((r) => r.elapsedMs);
  const avgMs = (times.reduce((a, b) => a + b, 0) / times.length).toFixed(1);
  const maxMs = Math.max(...times);
  console.log(`\nLatency (parallel batch of ${times.length}): avg=${avgMs}ms | max=${maxMs}ms`);

  if (failures.length > 0) {
    console.error('\nFAILURES:');
    failures.forEach((f) => console.error(`  - ${f}`));
    process.exit(1);
  }
  console.log('\nALL ASSERTIONS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
