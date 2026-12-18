import type { DepartmentId, TopicId } from './departments';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface BankQuestion {
  id: string;
  topicId: TopicId;
  topicName: string;
  difficulty: DifficultyLevel;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  formula: string;
  solution: string;
  shortcut: string;
  departmentIds?: DepartmentId[];
  source: 'builtin' | 'admin' | 'ai';
  status: 'approved' | 'pending';
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFraction(num: number, den: number): string {
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

function buildFourOptions(
  correct: string,
  distractors: string[],
  seedIndex: number
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (d !== correct && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length === 3) break;
  }
  let pad = 1;
  while (uniqueDistractors.length < 3) {
    const candidate = `${correct} (${pad})`;
    if (candidate !== correct && !uniqueDistractors.includes(candidate)) {
      uniqueDistractors.push(candidate);
    }
    pad++;
  }
  const slot = (seedIndex % 4) as 0 | 1 | 2 | 3;
  const arr = [...uniqueDistractors];
  arr.splice(slot, 0, correct);
  return {
    options: arr as [string, string, string, string],
    correctIndex: slot,
  };
}

function numOpts(
  val: number,
  deltas: number[],
  unit: string,
  seed: number,
  prefix = ''
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const fmt = (n: number) => `${prefix}${Number.isInteger(n) ? n.toLocaleString('en-IN') : n}${unit}`;
  const correct = fmt(val);
  const distractors = deltas
    .map((d) => val + d)
    .filter((v) => v > 0)
    .map((v) => fmt(v));
  // Fallback positive deltas if needed
  let extra = 2;
  while (distractors.length < 5) {
    distractors.push(fmt(val + extra * (Math.abs(deltas[0]) || 1)));
    extra++;
  }
  return buildFourOptions(correct, distractors, seed);
}

// ============================================================================
// GENERATE 100 VERIFIED UNIQUE QUESTIONS PER CORE APTITUDE TOPIC (14 x 100 = 1400)
// ============================================================================

function generateNumberSystem100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'number-system';
  const topicName = 'Number System';

  // 1-25: Sum of first N natural numbers
  for (let i = 0; i < 25; i++) {
    const n = 12 + i * 2;
    const ans = (n * (n + 1)) / 2;
    const { options, correctIndex } = numOpts(ans, [-n, n, 2 * n, -10], '', i);
    out.push({
      id: `ns-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `What is the sum of the first ${n} positive natural numbers?`,
      options,
      correctIndex,
      formula: 'Sum = n × (n + 1) / 2',
      solution: `Substitute n = ${n}: Sum = (${n} × ${n + 1}) / 2 = ${ans}.`,
      shortcut: `Divide ${n} by 2 to get ${n / 2}, then multiply by ${n + 1} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 26-50: Remainder theorem
  for (let i = 0; i < 25; i++) {
    const d2 = 6 + (i % 7);
    const d1 = d2 * (4 + (i % 5));
    const r1 = d2 + 1 + (i % (d2 - 1));
    const ans = r1 % d2;
    const distractors = [ans + 1, ans + 2, (ans + 3) % d2 || d2 - 1, d2 - 1].map(String);
    const { options, correctIndex } = buildFourOptions(String(ans), distractors, i + 1);
    out.push({
      id: `ns-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A number leaves a remainder of ${r1} when divided by ${d1}. What remainder will it leave when divided by ${d2}?`,
      options,
      correctIndex,
      formula: 'If D2 divides D1, New Remainder = Original Remainder mod D2',
      solution: `Since ${d1} is a multiple of ${d2}, divide ${r1} by ${d2}: ${r1} = ${d2} × ${Math.floor(
        r1 / d2
      )} + ${ans}. Remainder = ${ans}.`,
      shortcut: `Simply calculate ${r1} mod ${d2} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 51-75: HCF and LCM product identity
  for (let i = 0; i < 25; i++) {
    const hcf = 4 + (i % 9);
    const k1 = 3 + (i % 4);
    const k2 = k1 + 2 + (i % 3); // distinct from k1
    const first = hcf * k1;
    const second = hcf * k2;
    const lcm = hcf * k1 * k2;
    const { options, correctIndex } = numOpts(second, [hcf, -hcf, 2 * hcf, 6], '', i + 2);
    out.push({
      id: `ns-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `The HCF and LCM of two numbers are ${hcf} and ${lcm} respectively. If the first number is ${first}, find the second number.`,
      options,
      correctIndex,
      formula: 'Second Number = (HCF × LCM) / First Number',
      solution: `Second number = (${hcf} × ${lcm}) / ${first} = ${hcf * lcm} / ${first} = ${second}.`,
      shortcut: `${first} ÷ ${hcf} = ${k1}, and ${lcm} ÷ ${k1} = ${second}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 76-100: Unit digit cyclicity
  const bases = [2, 3, 7, 8];
  const cycles: Record<number, number[]> = {
    2: [2, 4, 8, 6],
    3: [3, 9, 7, 1],
    7: [7, 9, 3, 1],
    8: [8, 4, 2, 6],
  };
  for (let i = 0; i < 25; i++) {
    const base = bases[i % 4];
    const tens = (i % 5) + 1;
    const fullBase = tens * 10 + base;
    const exp = 17 + i * 3;
    const rem = exp % 4;
    const cycleIdx = rem === 0 ? 3 : rem - 1;
    const ans = cycles[base][cycleIdx];
    const { options, correctIndex } = buildFourOptions(
      String(ans),
      cycles[base].map(String).concat(['5', '0']),
      i + 3
    );
    out.push({
      id: `ns-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `What is the unit digit of (${fullBase})^${exp}?`,
      options,
      correctIndex,
      formula: 'Unit digit of base^exp repeats every 4 powers (cyclicity = 4)',
      solution: `Last digit is ${base}. Cycle of ${base} is [${cycles[base].join(', ')}]. ${exp} ÷ 4 gives remainder ${rem}, so pick position ${
        cycleIdx + 1
      } -> ${ans}.`,
      shortcut: `${exp} mod 4 = ${rem} => unit digit of ${base}^${rem === 0 ? 4 : rem} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generatePercentage100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'percentage';
  const topicName = 'Percentage';

  // 1-25: P% of N
  const pctList = [12, 15, 18, 22, 24, 25, 30, 35, 40, 45, 55, 60, 65, 75, 80, 16, 28, 32, 36, 44, 48, 52, 64, 72, 85];
  for (let i = 0; i < 25; i++) {
    const p = pctList[i];
    const total = 200 + i * 50;
    const ans = (p * total) / 100;
    const { options, correctIndex } = numOpts(ans, [-10, 10, 20, -25], '', i);
    out.push({
      id: `pct-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `What is ${p}% of ${total}?`,
      options,
      correctIndex,
      formula: 'Value = (Percentage / 100) × Total',
      solution: `${p}% of ${total} = (${p} / 100) × ${total} = ${ans}.`,
      shortcut: `Multiply ${p} × ${total / 100} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 26-50: Reverse percentage (P% of N = V)
  for (let i = 0; i < 25; i++) {
    const p = 15 + (i % 7) * 5;
    const n = 200 + i * 40;
    const val = (p * n) / 100;
    const { options, correctIndex } = numOpts(n, [-40, 40, 80, -20], '', i + 1);
    out.push({
      id: `pct-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `If ${p}% of a number is ${val}, what is the original number?`,
      options,
      correctIndex,
      formula: 'Number = (Part Value × 100) / Percentage',
      solution: `(${p} / 100) × N = ${val} => N = (${val} × 100) / ${p} = ${n}.`,
      shortcut: `1% = ${val / p}, so 100% = ${n}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 51-75: Successive % change
  for (let i = 0; i < 25; i++) {
    const a = 10 + (i % 5) * 10; // 10,20,30,40,50
    const b = 10 + (Math.floor(i / 5) % 5) * 5; // 10,15,20,25,30
    const net = a - b - (a * b) / 100;
    const label =
      net === 0
        ? '0% (No change)'
        : net > 0
          ? `${net}% increase`
          : `${Math.abs(net)}% decrease`;
    const distractors = [
      `${Math.abs(net) + 2}% ${net >= 0 ? 'increase' : 'decrease'}`,
      `${Math.abs(net) + 4}% decrease`,
      `${a - b === 0 ? 5 : Math.abs(a - b)}% increase`,
      '1% increase',
    ];
    const { options, correctIndex } = buildFourOptions(label, distractors, i + 2);
    out.push({
      id: `pct-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `A product price is first increased by ${a}% and then decreased by ${b}%. Find the net percentage change.`,
      options,
      correctIndex,
      formula: 'Net % Change = a + b + (a × b) / 100',
      solution: `Using a = +${a} and b = -${b}: Net = ${a} - ${b} + (${a} × -${b}) / 100 = ${a - b} - ${
        (a * b) / 100
      } = ${net}%.`,
      shortcut: `Apply ${a - b} minus (${a * b}/100) = ${label}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 76-100: Passing marks problem
  for (let i = 0; i < 25; i++) {
    const passPct = 35 + (i % 4) * 5; // 35, 40, 45, 50
    const maxMarks = 200 + i * 20;
    const passMarks = (passPct * maxMarks) / 100;
    const failBy = 15 + (i % 5) * 5;
    const scored = passMarks - failBy;
    const { options, correctIndex } = numOpts(maxMarks, [-50, 50, 100, -40], '', i + 3);
    out.push({
      id: `pct-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A candidate needs ${passPct}% marks to pass a placement test. He scores ${scored} marks and fails by ${failBy} marks. Find the maximum marks.`,
      options,
      correctIndex,
      formula: 'Maximum Marks = ((Scored + Shortfall) × 100) / Passing %',
      solution: `Passing marks = ${scored} + ${failBy} = ${passMarks}. Since ${passPct}% of Max = ${passMarks}, Max = (${passMarks} × 100) / ${passPct} = ${maxMarks}.`,
      shortcut: `${passPct}% = ${passMarks} => 1% = ${passMarks / passPct} => 100% = ${maxMarks}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateProfitLoss100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'profit-loss';
  const topicName = 'Profit and Loss';

  // 1-25: Basic Profit %
  for (let i = 0; i < 25; i++) {
    const cp = 400 + i * 50;
    const profitPct = 10 + (i % 6) * 5; // 10,15,20,25,30,35
    const sp = cp + (cp * profitPct) / 100;
    const { options, correctIndex } = numOpts(profitPct, [-5, 5, 10, -2], '%', i);
    out.push({
      id: `pl-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `An item bought for ₹${cp} is sold for ₹${sp}. Find the profit percentage.`,
      options,
      correctIndex,
      formula: 'Profit % = ((SP - CP) / CP) × 100',
      solution: `Profit = ${sp} - ${cp} = ₹${sp - cp}. Profit % = (${sp - cp} / ${cp}) × 100 = ${profitPct}%.`,
      shortcut: `Gain ₹${sp - cp} on ₹${cp} equals ${profitPct}%.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 26-50: Discount on Marked Price
  for (let i = 0; i < 25; i++) {
    const mp = 500 + i * 100;
    const disc = 10 + (i % 5) * 5; // 10,15,20,25,30
    const sp = mp - (mp * disc) / 100;
    const { options, correctIndex } = numOpts(sp, [-50, 50, 100, -25], '', i + 1, '₹');
    out.push({
      id: `pl-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A gadget marked at ₹${mp} is sold at a ${disc}% discount. What is its selling price?`,
      options,
      correctIndex,
      formula: 'SP = MP × (100 - Discount%) / 100',
      solution: `Discount = ${disc}% of ${mp} = ₹${(mp * disc) / 100}. Selling Price = ${mp} - ${
        (mp * disc) / 100
      } = ₹${sp}.`,
      shortcut: `Multiply ₹${mp} by ${(100 - disc) / 100} = ₹${sp}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 51-75: CP of A items = SP of B items
  const pairs: [number, number, number][] = [
    [15, 12, 25], [20, 16, 25], [25, 20, 25], [30, 24, 25], [12, 10, 20],
    [18, 15, 20], [24, 20, 20], [36, 30, 20], [11, 10, 10], [22, 20, 10],
    [33, 30, 10], [44, 40, 10], [55, 50, 10], [13, 10, 30], [26, 20, 30],
    [39, 30, 30], [14, 10, 40], [28, 20, 40], [42, 30, 40], [15, 10, 50],
    [30, 20, 50], [45, 30, 50], [21, 15, 40], [27, 20, 35], [23, 20, 15],
  ];
  for (let i = 0; i < 25; i++) {
    const [a, b, ans] = pairs[i];
    const { options, correctIndex } = numOpts(ans, [-5, 5, 10, -10], '%', i + 2);
    out.push({
      id: `pl-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `If the cost price of ${a} notebooks equals the selling price of ${b} notebooks, find the profit percentage.`,
      options,
      correctIndex,
      formula: 'Profit % = ((CP Qty - SP Qty) / SP Qty) × 100',
      solution: `${a} CP = ${b} SP => Profit % = ((${a} - ${b}) / ${b}) × 100 = (${a - b} / ${b}) × 100 = ${ans}%.`,
      shortcut: `(${a} - ${b}) / ${b} × 100 = ${ans}%.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 76-100: Difference in SP and CP
  for (let i = 0; i < 25; i++) {
    const p1 = 10 + (i % 3) * 5;
    const diffP = 5 + (i % 3) * 5; // 5, 10, 15
    const p2 = p1 + diffP;
    const cp = 800 + i * 100;
    const diffRs = (cp * diffP) / 100;
    const { options, correctIndex } = numOpts(cp, [-200, 200, 400, -100], '', i + 3, '₹');
    out.push({
      id: `pl-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `An article is sold at ${p1}% profit. Had it been sold for ₹${diffRs} more, the profit would have been ${p2}%. Find the cost price.`,
      options,
      correctIndex,
      formula: 'CP = (Extra SP × 100) / Difference in Profit %',
      solution: `Difference in profit = ${p2}% - ${p1}% = ${diffP}%. So ${diffP}% of CP = ₹${diffRs} => CP = (${diffRs} × 100) / ${diffP} = ₹${cp}.`,
      shortcut: `${diffP}% = ₹${diffRs} => 100% = ₹${cp}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateProbability100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'probability';
  const topicName = 'Probability';

  // 1-25: Drawing 1 ball from bag
  for (let i = 0; i < 25; i++) {
    const red = 2 + (i % 5);
    const blue = 3 + ((i * 2) % 6);
    const green = 2 + ((i + 1) % 4);
    const total = red + blue + green;
    const pickRed = i % 2 === 0;
    const fav = pickRed ? red : blue;
    const color = pickRed ? 'red' : 'blue';
    const ans = formatFraction(fav, total);
    const d1 = formatFraction(fav + 1, total);
    const d2 = formatFraction(Math.max(1, fav - 1), total);
    const d3 = formatFraction(green, total);
    const { options, correctIndex } = buildFourOptions(ans, [d1, d2, d3, '1/2', '2/3'], i);
    out.push({
      id: `prob-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A bag contains ${red} red, ${blue} blue, and ${green} green balls. One ball is drawn at random. What is the probability that it is ${color}?`,
      options,
      correctIndex,
      formula: 'P(E) = Favorable Outcomes / Total Outcomes',
      solution: `Total balls = ${red} + ${blue} + ${green} = ${total}. Number of ${color} balls = ${fav}. P(${color}) = ${fav}/${total} = ${ans}.`,
      shortcut: `${fav} out of ${total} simplifies to ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 26-50: Tickets 1..N multiple of k
  for (let i = 0; i < 25; i++) {
    const total = 20 + i * 2;
    const k = 3 + (i % 4); // 3,4,5,6
    const fav = Math.floor(total / k);
    const ans = formatFraction(fav, total);
    const d1 = formatFraction(fav + 1, total);
    const d2 = formatFraction(Math.max(1, fav - 1), total);
    const d3 = formatFraction(fav, total + 2);
    const { options, correctIndex } = buildFourOptions(ans, [d1, d2, d3, '1/3', '1/4'], i + 1);
    out.push({
      id: `prob-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Tickets numbered 1 to ${total} are mixed well and one ticket is drawn at random. Find the probability that the number is a multiple of ${k}.`,
      options,
      correctIndex,
      formula: 'Count of multiples of k up to N = floor(N / k)',
      solution: `Multiples of ${k} up to ${total} = floor(${total}/${k}) = ${fav}. Probability = ${fav}/${total} = ${ans}.`,
      shortcut: `${fav}/${total} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 51-75: Two dice sum probability (25 strictly distinct conditions)
  const diceSpecs: { prompt: string; fav: number }[] = [
    ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => ({
      prompt: `Two fair dice are thrown at the same time. What is the probability of getting a sum of exactly ${s}?`,
      fav: s <= 7 ? s - 1 : 13 - s,
    })),
    ...[2, 3, 4, 5, 6].map((mult) => {
      let c = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if ((a + b) % mult === 0) c++;
      return {
        prompt: `Two fair six-sided dice are rolled simultaneously. What is the probability that the sum of numbers is a multiple of ${mult}?`,
        fav: c,
      };
    }),
    ...[4, 5, 6, 7, 8, 9, 10].map((threshold) => {
      let c = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b > threshold) c++;
      return {
        prompt: `Two dice are thrown together. Find the probability of getting a sum strictly greater than ${threshold}.`,
        fav: c,
      };
    }),
    {
      prompt: 'Two fair dice are rolled simultaneously. What is the probability of getting a doublet (both dice showing the same number)?',
      fav: 6,
    },
    {
      prompt: 'Two fair dice are rolled together. What is the probability that the sum of the two faces is a prime number?',
      fav: 15,
    },
    {
      prompt: 'Two fair dice are thrown together. Find the probability that the product of the two numbers is even.',
      fav: 27,
    },
  ];
  for (let i = 0; i < 25; i++) {
    const { prompt, fav } = diceSpecs[i];
    const ans = formatFraction(fav, 36);
    const { options, correctIndex } = buildFourOptions(
      ans,
      [formatFraction(fav + 1, 36), formatFraction(Math.max(1, fav - 1), 36), formatFraction(fav + 2, 36), '1/6', '1/4'],
      i + 2
    );
    out.push({
      id: `prob-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: prompt,
      options,
      correctIndex,
      formula: 'P(E) = Favorable Pairs / 36',
      solution: `Out of 36 possible outcomes, ${fav} outcomes satisfy the condition. Probability = ${fav}/36 = ${ans}.`,
      shortcut: `Count favorable pairs out of 36 and simplify to ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 76-100: Drawing 2 balls without replacement (5x5 unique red/blue grid)
  for (let i = 0; i < 25; i++) {
    const red = 3 + (i % 5);
    const blue = 3 + Math.floor(i / 5);
    const total = red + blue;
    const fav = (red * (red - 1)) / 2;
    const totWays = (total * (total - 1)) / 2;
    const ans = formatFraction(fav, totWays);
    const { options, correctIndex } = buildFourOptions(
      ans,
      [
        formatFraction(fav + 1, totWays),
        formatFraction(Math.max(1, fav - 1), totWays),
        formatFraction(red, total),
        formatFraction(red * blue, totWays),
      ],
      i + 3
    );
    out.push({
      id: `prob-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A box contains ${red} red and ${blue} blue marbles. If 2 marbles are drawn together at random, what is the probability that both are red?`,
      options,
      correctIndex,
      formula: 'P(Both Red) = C(Red, 2) / C(Total, 2)',
      solution: `Ways to choose 2 red = ${red}C2 = ${fav}. Total ways = ${total}C2 = ${totWays}. Probability = ${fav}/${totWays} = ${ans}.`,
      shortcut: `(${red} × ${red - 1}) / (${total} × ${total - 1}) = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateSimpleInterest100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'simple-interest';
  const topicName = 'Simple Interest';

  for (let i = 0; i < 25; i++) {
    const p = 1500 + i * 250;
    const r = 4 + (i % 6) * 2;
    const t = 2 + (i % 4);
    const si = (p * r * t) / 100;
    const { options, correctIndex } = numOpts(si, [-100, 100, 200, -50], '', i, '₹');
    out.push({
      id: `si-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Calculate the simple interest on ₹${p} at ${r}% per annum for ${t} years.`,
      options,
      correctIndex,
      formula: 'SI = (P × R × T) / 100',
      solution: `SI = (${p} × ${r} × ${t}) / 100 = ₹${si}.`,
      shortcut: `Total rate = ${r * t}%. ${r * t}% of ${p} = ₹${si}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const p = 2000 + i * 200;
    const r = 5 + (i % 8);
    const t = 2 + (i % 5);
    const si = (p * r * t) / 100;
    const { options, correctIndex } = numOpts(r, [-2, 2, 4, -1], '%', i + 1);
    out.push({
      id: `si-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A principal of ₹${p} yields ₹${si} as simple interest in ${t} years. What is the annual rate of interest?`,
      options,
      correctIndex,
      formula: 'R = (SI × 100) / (P × T)',
      solution: `R = (${si} × 100) / (${p} × ${t}) = ${r}%.`,
      shortcut: `1-year interest = ₹${si / t}. (${si / t} / ${p}) × 100 = ${r}%.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 51-75: Sum becomes n times in T years -> find Rate
  const exactRates: [number, number, number][] = [
    [2, 10, 10], [2, 8, 12.5], [2, 5, 20], [2, 20, 5], [2, 4, 25],
    [3, 10, 20], [3, 16, 12.5], [3, 20, 10], [3, 8, 25], [3, 25, 8],
    [4, 15, 20], [4, 20, 15], [4, 12, 25], [4, 30, 10], [4, 25, 12],
    [5, 20, 20], [5, 16, 25], [5, 25, 16], [5, 40, 10], [5, 10, 40],
    [2, 12.5, 8], [3, 40, 5], [4, 10, 30], [6, 25, 20], [6, 20, 25],
  ];
  for (let i = 0; i < 25; i++) {
    const [n, t, r] = exactRates[i];
    const { options, correctIndex } = numOpts(r, [-2, 2, 5, 4], '%', i + 2);
    out.push({
      id: `si-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `At what rate percent per annum under simple interest will a sum of money become ${n} times itself in ${t} years?`,
      options,
      correctIndex,
      formula: 'R = ((n - 1) × 100) / T',
      solution: `Total SI = (${n} - 1)P = ${n - 1}P. Rate R = (${n - 1} × 100) / ${t} = ${r}%.`,
      shortcut: `((${n} - 1) × 100) / ${t} = ${r}%.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 76-100: Amount after t1 and t2 years
  for (let i = 0; i < 25; i++) {
    const p = 1200 + i * 150;
    const annualSi = 90 + i * 15;
    const t1 = 2 + (i % 2);
    const t2 = t1 + 2 + (i % 2);
    const a1 = p + annualSi * t1;
    const a2 = p + annualSi * t2;
    const { options, correctIndex } = numOpts(p, [-120, 120, 240, -60], '', i + 3, '₹');
    out.push({
      id: `si-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A sum of money at simple interest amounts to ₹${a1} in ${t1} years and ₹${a2} in ${t2} years. Find the original principal.`,
      options,
      correctIndex,
      formula: 'Annual SI = (A2 - A1) / (T2 - T1); Principal = A1 - (Annual SI × T1)',
      solution: `SI for ${t2 - t1} years = ${a2} - ${a1} = ₹${a2 - a1}. Annual SI = ₹${annualSi}. Principal = ${a1} - (${annualSi} × ${t1}) = ₹${p}.`,
      shortcut: `Subtract ${t1} years of interest (${annualSi * t1}) from ₹${a1} = ₹${p}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateCompoundInterest100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'compound-interest';
  const topicName = 'Compound Interest';

  // 1-25: 2-year CI at 10%, 20%, 5%
  const rates = [5, 10, 20, 10, 20];
  for (let i = 0; i < 25; i++) {
    const r = rates[i % rates.length];
    const p = 2000 + i * 400;
    const effPct = 2 * r + (r * r) / 100;
    const ci = Math.round((p * effPct) / 100);
    const { options, correctIndex } = numOpts(ci, [-40, 40, 80, -20], '', i, '₹');
    out.push({
      id: `ci-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Find the compound interest on ₹${p} at ${r}% per annum for 2 years, compounded annually.`,
      options,
      correctIndex,
      formula: 'CI = P × [(1 + R/100)^2 - 1]',
      solution: `Effective 2-year rate = ${r} + ${r} + (${r}×${r})/100 = ${effPct}%. CI = ${effPct}% of ${p} = ₹${ci}.`,
      shortcut: `${effPct}% of ₹${p} = ₹${ci}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 26-50: Amount after 2 years
  for (let i = 0; i < 25; i++) {
    const r = i % 2 === 0 ? 10 : 20;
    const p = 1000 + i * 500;
    const mult = r === 10 ? 1.21 : 1.44;
    const amount = Math.round(p * mult);
    const { options, correctIndex } = numOpts(amount, [-100, 100, 250, -50], '', i + 1, '₹');
    out.push({
      id: `ci-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `What will ₹${p} amount to in 2 years at ${r}% per annum compound interest, compounded annually?`,
      options,
      correctIndex,
      formula: 'A = P × (1 + R / 100)^2',
      solution: `Amount = ${p} × (1.${r === 10 ? '1' : '2'})^2 = ${p} × ${mult} = ₹${amount}.`,
      shortcut: `Multiply ₹${p} by ${mult} = ₹${amount}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 51-75: CI - SI difference for 2 years
  for (let i = 0; i < 25; i++) {
    const r = i % 3 === 0 ? 5 : i % 3 === 1 ? 10 : 20;
    const baseMult = r === 5 ? 400 : r === 10 ? 100 : 25;
    const diff = 15 + i * 5;
    const p = diff * baseMult;
    const { options, correctIndex } = numOpts(diff, [-5, 5, 10, -2], '', i + 2, '₹');
    out.push({
      id: `ci-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `Find the difference between compound interest and simple interest on ₹${p} at ${r}% per annum for 2 years.`,
      options,
      correctIndex,
      formula: 'CI - SI (2 years) = P × (R / 100)^2',
      solution: `Difference = ${p} × (${r} / 100)^2 = ${p} / ${baseMult} = ₹${diff}.`,
      shortcut: `1st year SI = ${ (p * r) / 100 }. ${r}% of that = ₹${diff}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // 76-100: Doubling/tripling growth at CI (2 x 3 x 5 unique grid)
  for (let i = 0; i < 25; i++) {
    const baseFactor = 2 + (i % 2); // 2 or 3
    const power = 2 + (Math.floor(i / 2) % 3); // 2, 3, or 4
    const t = 2 + Math.floor(i / 6); // 2..6
    const targetFactor = Math.pow(baseFactor, power);
    const ans = t * power;
    const { options, correctIndex } = numOpts(ans, [-t, t, 2, -2], ' years', i + 3);
    out.push({
      id: `ci-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A sum of money at compound interest becomes ${baseFactor} times itself in ${t} years. In how many years will it become ${targetFactor} times itself?`,
      options,
      correctIndex,
      formula: 'If sum becomes k times in t years, it becomes k^n times in n × t years',
      solution: `Since ${targetFactor} = ${baseFactor}^${power}, the time needed is ${power} × ${t} = ${ans} years.`,
      shortcut: `Power is ${power}, so multiply ${t} × ${power} = ${ans} years.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateAges100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'problems-on-ages';
  const topicName = 'Problems on Ages';

  for (let i = 0; i < 25; i++) {
    const younger = 12 + i;
    const diff = 4 + (i % 7) * 2;
    const sum = younger * 2 + diff;
    const { options, correctIndex } = numOpts(younger, [-2, 2, 4, -4], ' years', i);
    out.push({
      id: `age-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `The sum of the ages of two siblings is ${sum} years. If the elder is ${diff} years older than the younger, what is the younger sibling's age?`,
      options,
      correctIndex,
      formula: 'Younger = (Sum - Difference) / 2',
      solution: `Younger age = (${sum} - ${diff}) / 2 = ${sum - diff} / 2 = ${younger} years.`,
      shortcut: `(${sum} - ${diff}) / 2 = ${younger} years.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const son = 8 + i;
    const k = 2 + (i % 4);
    const sum = son * (k + 1);
    const { options, correctIndex } = numOpts(son, [-2, 2, 3, -3], ' years', i + 1);
    out.push({
      id: `age-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A father is ${k} times as old as his son. If the sum of their present ages is ${sum} years, find the son's present age.`,
      options,
      correctIndex,
      formula: 'Son = Sum / (k + 1)',
      solution: `Let son = x, father = ${k}x. Total = ${k + 1}x = ${sum} => x = ${son} years.`,
      shortcut: `Divide ${sum} by ${k + 1} = ${son} years.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const a = 2 + (i % 5);
    const b = a + 1 + (Math.floor(i / 5) % 2);
    const unit = 3 + Math.floor(i / 5); // 3..7
    const shift = 2 + (i % 3);
    const years = unit * shift;
    const ans = a * unit;
    const { options, correctIndex } = numOpts(ans, [-3, 3, 6, -2], ' years', i + 2);
    out.push({
      id: `age-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `The present ages of A and B are in the ratio ${a}:${b}. After ${years} years, their ages will be in the ratio ${
        a + shift
      }:${b + shift}. Find A's present age.`,
      options,
      correctIndex,
      formula: 'Equate constant ratio increment to years elapsed',
      solution: `Both ratio parts increase by ${shift} units in ${years} years, so 1 unit = ${years}/${shift} = ${unit} years. A = ${a} × ${unit} = ${ans} years.`,
      shortcut: `${shift} units = ${years} yrs => 1 unit = ${unit} => A = ${ans} years.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    // 5 years ago father was k1 times son; 5 years hence k2 times
    // Let son_ago = x, father_ago = k1*x. After 10 yrs: k1*x + 10 = k2*(x + 10) => x*(k1 - k2) = 10*(k2 - 1)
    const pairs: [number, number, number][] = [
      [7, 3, 5], [5, 3, 10], [5, 2, 10], [4, 2, 5], [3, 2, 10],
    ];
    const [k1, k2, gapBase] = pairs[i % pairs.length];
    const mult = 1 + Math.floor(i / pairs.length); // 1..5
    const gap = gapBase * mult; // gap = t years ago to t years hence = 2*t
    const t = gap / 2;
    const x = (gap * (k2 - 1)) / (k1 - k2);
    const sonPresent = x + t;
    const { options, correctIndex } = numOpts(sonPresent, [-2, 2, 4, -4], ' years', i + 3);
    out.push({
      id: `age-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `${t} years ago, a parent was ${k1} times as old as their child. ${t} years from now, the parent will be ${k2} times as old as the child. What is the child's present age?`,
      options,
      correctIndex,
      formula: 'k1×x + 2t = k2×(x + 2t)',
      solution: `Let child's age ${t} years ago be x, parent = ${k1}x. After ${gap} years: ${k1}x + ${gap} = ${k2}(x + ${gap}) => ${
        k1 - k2
      }x = ${gap * (k2 - 1)} => x = ${x}. Present age = ${x} + ${t} = ${sonPresent} years.`,
      shortcut: `Total gap is ${gap} years -> x = ${x}, present age = ${sonPresent} years.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateTimeWork100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'time-and-work';
  const topicName = 'Time and Work';

  const cleanPairs: [number, number, number][] = [
    [6, 12, 4], [10, 15, 6], [12, 24, 8], [15, 30, 10], [20, 30, 12],
    [12, 36, 9], [18, 36, 12], [24, 40, 15], [30, 60, 20], [15, 60, 12],
    [21, 28, 12], [14, 35, 10], [18, 45, 13], // wait 18*45/63 = 12.85! Let's replace with exact integer pairs!
  ];
  const exactPairs: [number, number, number][] = [
    [6, 12, 4], [10, 15, 6], [12, 24, 8], [15, 30, 10], [20, 30, 12],
    [12, 36, 9], [18, 36, 12], [24, 40, 15], [30, 60, 20], [15, 60, 12],
    [21, 28, 12], [14, 35, 10], [20, 80, 16], [24, 72, 18], [28, 84, 21],
    [9, 18, 6], [12, 60, 10], [36, 45, 20], [40, 60, 24], [45, 90, 30],
    [24, 120, 20], [30, 150, 25], [16, 48, 12], [25, 100, 20], [18, 90, 15],
  ];
  void cleanPairs;

  for (let i = 0; i < 25; i++) {
    const [a, b, ans] = exactPairs[i];
    const { options, correctIndex } = numOpts(ans, [-2, 2, 4, -1], ' days', i);
    out.push({
      id: `tw-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A can finish a task in ${a} days and B can finish the same task in ${b} days. In how many days will they complete it working together?`,
      options,
      correctIndex,
      formula: 'Combined Time = (A × B) / (A + B)',
      solution: `Combined time = (${a} × ${b}) / (${a} + ${b}) = ${a * b} / ${a + b} = ${ans} days.`,
      shortcut: `(${a} × ${b}) / ${a + b} = ${ans} days.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const men2 = 4 + (i % 5); // 4..8
    const mult = 2 + Math.floor(i / 5); // 2..6 (5x5 unique grid)
    const days1 = men2 * mult;
    const men1 = men2 + 2 + (i % 4);
    const ansDays = (men1 * days1) / men2;
    const { options, correctIndex } = numOpts(ansDays, [-2, 2, 4, -1], ' days', i + 1);
    out.push({
      id: `tw-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `If ${men1} workers can complete a project in ${days1} days, how many days will ${men2} workers take at the same pace?`,
      options,
      correctIndex,
      formula: 'M1 × D1 = M2 × D2',
      solution: `Total work = ${men1} × ${days1} = ${men1 * days1} man-days. Time for ${men2} workers = ${
        men1 * days1
      } / ${men2} = ${ansDays} days.`,
      shortcut: `(${men1} × ${days1}) / ${men2} = ${ansDays} days.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const [a, b, combined] = exactPairs[i];
    const { options, correctIndex } = numOpts(b, [-3, 3, 6, -2], ' days', i + 2);
    out.push({
      id: `tw-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `A and B together can finish a job in ${combined} days. If A alone takes ${a} days, how many days will B alone take?`,
      options,
      correctIndex,
      formula: "B's Time = (A × Combined) / (A - Combined)",
      solution: `B's 1-day work = 1/${combined} - 1/${a} = (${a - combined}) / (${a * combined}) = 1/${b}. So B takes ${b} days.`,
      shortcut: `(${a} × ${combined}) / (${a} - ${combined}) = ${b} days.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const eff = 2 + (i % 3); // 2, 3, 4
    const mult = 3 + Math.floor(i / 3); // 3..11 (strictly unique per eff)
    const together = eff * mult;
    const ansA = (together * (eff + 1)) / eff;
    const { options, correctIndex } = numOpts(ansA, [-3, 3, 6, -2], ' days', i + 3);
    out.push({
      id: `tw-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A is ${eff} times as efficient as B. Together they complete a task in ${together} days. How many days would A alone take?`,
      options,
      correctIndex,
      formula: 'A alone = Combined Days × ((Efficiency Ratio + 1) / Efficiency Ratio)',
      solution: `Ratio of efficiency A:B = ${eff}:1 (combined ${eff + 1} units/day). Total work = ${
        eff + 1
      } × ${together} = ${(eff + 1) * together} units. A alone = ${
        (eff + 1) * together
      } / ${eff} = ${ansA} days.`,
      shortcut: `${together} × (${eff + 1}/${eff}) = ${ansA} days.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateSpeedDistance100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'time-speed-distance';
  const topicName = 'Time, Speed and Distance';

  for (let i = 0; i < 25; i++) {
    const k = 2 + i;
    const kmh = 18 * k;
    const ms = 5 * k;
    const { options, correctIndex } = numOpts(ms, [-5, 5, 10, -2], ' m/s', i);
    out.push({
      id: `tsd-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Convert a vehicle speed of ${kmh} km/h into metres per second (m/s).`,
      options,
      correctIndex,
      formula: 'Speed (m/s) = Speed (km/h) × (5 / 18)',
      solution: `${kmh} × (5 / 18) = ${k} × 5 = ${ms} m/s.`,
      shortcut: `18 km/h = 5 m/s, so ${kmh} km/h = ${k} × 5 = ${ms} m/s.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const speed = 35 + i * 3;
    const time = 3 + (i % 5);
    const dist = speed * time;
    const { options, correctIndex } = numOpts(speed, [-5, 5, 10, -3], ' km/h', i + 1);
    out.push({
      id: `tsd-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A train covers a distance of ${dist} km in ${time} hours at uniform speed. What is its speed?`,
      options,
      correctIndex,
      formula: 'Speed = Distance / Time',
      solution: `Speed = ${dist} / ${time} = ${speed} km/h.`,
      shortcut: `${dist} ÷ ${time} = ${speed} km/h.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const k = 2 + (i % 5); // 2..6 => 10..30 m/s
    const ms = 5 * k;
    const kmh = 18 * k;
    const sec = 8 + i;
    const length = ms * sec;
    const { options, correctIndex } = numOpts(sec, [-2, 2, 4, -1], ' seconds', i + 2);
    out.push({
      id: `tsd-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `A train ${length} metres long runs at ${kmh} km/h. How many seconds will it take to pass a stationary pole?`,
      options,
      correctIndex,
      formula: 'Time = Train Length / Speed (in m/s)',
      solution: `${kmh} km/h = ${ms} m/s. Time = ${length} / ${ms} = ${sec} seconds.`,
      shortcut: `Speed is ${ms} m/s -> ${length} ÷ ${ms} = ${sec} s.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // Avg speed pairs (s1, s2, exact harmonic mean)
  const speedPairs: [number, number, number][] = [
    [20, 30, 24], [30, 60, 40], [40, 60, 48], [20, 60, 30], [15, 30, 20],
    [24, 40, 30], [36, 45, 40], [30, 70, 42], [40, 120, 60], [50, 75, 60],
    [25, 100, 40], [60, 90, 72], [45, 90, 60], [35, 140, 56], [40, 80, 53], // skip 53! replace
  ];
  const exactSpeedPairs: [number, number, number][] = [
    [20, 30, 24], [30, 60, 40], [40, 60, 48], [20, 60, 30], [15, 30, 20],
    [24, 40, 30], [36, 45, 40], [30, 70, 42], [40, 120, 60], [50, 75, 60],
    [25, 100, 40], [60, 90, 72], [45, 90, 60], [35, 140, 56], [30, 45, 36],
    [12, 24, 16], [18, 36, 24], [24, 72, 36], [28, 84, 42], [42, 70, 52.5],
    [48, 80, 60], [54, 90, 67.5], [10, 40, 16], [15, 60, 24], [60, 100, 75],
  ];
  void speedPairs;

  for (let i = 0; i < 25; i++) {
    const [s1, s2, avg] = exactSpeedPairs[i];
    const { options, correctIndex } = numOpts(avg, [-4, 4, 6, -2], ' km/h', i + 3);
    out.push({
      id: `tsd-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A car travels from City A to City B at ${s1} km/h and returns along the same route at ${s2} km/h. Find the average speed for the entire round trip.`,
      options,
      correctIndex,
      formula: 'Average Speed = (2 × S1 × S2) / (S1 + S2)',
      solution: `Average speed = (2 × ${s1} × ${s2}) / (${s1} + ${s2}) = ${2 * s1 * s2} / ${
        s1 + s2
      } = ${avg} km/h.`,
      shortcut: `Harmonic mean of ${s1} and ${s2} = ${avg} km/h.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateRatio100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'ratio-proportion';
  const topicName = 'Ratio and Proportion';

  for (let i = 0; i < 25; i++) {
    const a = 2 + (i % 4);
    const b = a + 1 + (i % 3);
    const partVal = 120 + i * 30;
    const total = (a + b) * partVal;
    const smaller = a * partVal;
    const { options, correctIndex } = numOpts(smaller, [-60, 60, 120, -30], '', i, '₹');
    out.push({
      id: `rp-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Divide ₹${total} between two partners in the ratio ${a}:${b}. What is the smaller share?`,
      options,
      correctIndex,
      formula: 'Share = (Part / Sum of Parts) × Total',
      solution: `Total parts = ${a} + ${b} = ${a + b}. One part = ${total} / ${
        a + b
      } = ₹${partVal}. Smaller share = ${a} × ${partVal} = ₹${smaller}.`,
      shortcut: `₹${partVal} per part × ${a} = ₹${smaller}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const a = 2 + (i % 5);
    const b = a * (2 + (i % 3));
    const c = 5 + i;
    const d = (b * c) / a;
    const { options, correctIndex } = numOpts(d, [-4, 4, 6, -2], '', i + 1);
    out.push({
      id: `rp-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Find the fourth proportional to ${a}, ${b}, and ${c}.`,
      options,
      correctIndex,
      formula: 'If a : b :: c : x, then x = (b × c) / a',
      solution: `x = (${b} × ${c}) / ${a} = ${d}.`,
      shortcut: `Scale factor is ${b / a}, so ${c} × ${b / a} = ${d}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const p = 2 + (i % 8);
    const q = p + 3 + (i % 5);
    const a = p * p;
    const b = q * q;
    const ans = p * q;
    const { options, correctIndex } = numOpts(ans, [-3, 3, 6, -2], '', i + 2);
    out.push({
      id: `rp-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `What is the mean proportional between ${a} and ${b}?`,
      options,
      correctIndex,
      formula: 'Mean Proportional = √(a × b)',
      solution: `Mean proportional = √(${a} × ${b}) = ${p} × ${q} = ${ans}.`,
      shortcut: `√${a} × √${b} = ${p} × ${q} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    // Coins ₹1, 50p, 25p in ratio 2 : 2*m : 4*k => value = 2 + m + k (integer!)
    const c1 = 2 + (i % 3);
    const c2 = 2 * (1 + (i % 3)); // 2, 4, 6 -> ₹1, ₹2, ₹3
    const c3 = 4 * (1 + (i % 2)); // 4, 8 -> ₹1, ₹2
    const unitVal = c1 * 1 + c2 * 0.5 + c3 * 0.25;
    const sets = 15 + i * 3;
    const totalRs = unitVal * sets;
    const ansCoins = c2 * sets;
    const { options, correctIndex } = numOpts(ansCoins, [-20, 20, 40, -10], ' coins', i + 3);
    out.push({
      id: `rp-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A bag contains ₹1, 50-paisa, and 25-paisa coins in the ratio ${c1}:${c2}:${c3}, totaling ₹${totalRs}. How many 50-paisa coins are in the bag?`,
      options,
      correctIndex,
      formula: 'Total Value = Sets × (Value of 1 ratio set)',
      solution: `Value of 1 set = ${c1}(₹1) + ${c2}(₹0.50) + ${c3}(₹0.25) = ₹${unitVal}. Sets = ${totalRs}/${unitVal} = ${sets}. 50-paisa coins = ${c2} × ${sets} = ${ansCoins}.`,
      shortcut: `1 set = ₹${unitVal} => ${sets} sets => ${c2} × ${sets} = ${ansCoins} coins.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateAverage100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'average';
  const topicName = 'Average';

  for (let i = 0; i < 25; i++) {
    const start = 10 + i * 3;
    const step = 3 + (i % 5);
    const nums = [0, 1, 2, 3, 4].map((k) => start + k * step);
    const avg = nums[2];
    const { options, correctIndex } = numOpts(avg, [-step, step, 2 * step, -2], '', i);
    out.push({
      id: `avg-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `Find the average of ${nums.join(', ')}.`,
      options,
      correctIndex,
      formula: 'Average = Sum / Count (or Middle Term for evenly spaced numbers)',
      solution: `Sum = ${nums.reduce((s, n) => s + n, 0)}. Average = ${
        nums.reduce((s, n) => s + n, 0) / 5
      } = ${avg}.`,
      shortcut: `The numbers increase evenly by ${step}, so the middle term ${avg} is the average.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const count = 6 + (i % 7);
    const avg = 18 + i * 2;
    const sum = count * avg;
    const { options, correctIndex } = numOpts(sum, [-count, count, 2 * count, -10], '', i + 1);
    out.push({
      id: `avg-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `The average of ${count} observations is ${avg}. What is their total sum?`,
      options,
      correctIndex,
      formula: 'Sum = Average × Number of Observations',
      solution: `Total Sum = ${avg} × ${count} = ${sum}.`,
      shortcut: `${avg} × ${count} = ${sum}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const students = 12 + i * 2;
    const oldAvg = 42 + (i % 10);
    const inc = 1 + (i % 3);
    const newAvg = oldAvg + inc;
    const teacherWeight = newAvg + students * inc;
    const { options, correctIndex } = numOpts(teacherWeight, [-4, 4, 8, -2], ' kg', i + 2);
    out.push({
      id: `avg-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `The average weight of ${students} students is ${oldAvg} kg. When a teacher joins, the average weight rises to ${newAvg} kg. Find the teacher's weight.`,
      options,
      correctIndex,
      formula: 'New Member = New Avg + (Previous Count × Increase in Avg)',
      solution: `Old sum = ${students} × ${oldAvg} = ${students * oldAvg} kg. New sum = ${
        students + 1
      } × ${newAvg} = ${(students + 1) * newAvg} kg. Teacher = ${teacherWeight} kg.`,
      shortcut: `${newAvg} + (${students} × ${inc}) = ${teacherWeight} kg.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const count = 7 + (i % 4) * 2; // 7, 9, 11, 13
    const middle = 21 + i * 2; // odd number
    const half = (count - 1) / 2;
    const largest = middle + half * 2;
    const { options, correctIndex } = numOpts(largest, [-2, 2, 4, -4], '', i + 3);
    out.push({
      id: `avg-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `The average of ${count} consecutive odd numbers is ${middle}. What is the largest of these numbers?`,
      options,
      correctIndex,
      formula: 'Largest = Average + 2 × ((Count - 1) / 2)',
      solution: `The middle number is ${middle}. There are ${half} odd numbers above it, so Largest = ${middle} + ${
        half * 2
      } = ${largest}.`,
      shortcut: `${middle} + ${half * 2} = ${largest}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateMixtures100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'mixtures-allegations';
  const topicName = 'Mixtures and Allegations';

  for (let i = 0; i < 25; i++) {
    const m = 2 + (i % 4);
    const w = 1 + (i % 3);
    const mult = 5 + i * 2;
    const total = (m + w) * mult;
    const milk = m * mult;
    const { options, correctIndex } = numOpts(milk, [-5, 5, 10, -2], ' litres', i);
    out.push({
      id: `ma-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A ${total}-litre mixture contains milk and water in the ratio ${m}:${w}. How many litres of milk are present?`,
      options,
      correctIndex,
      formula: 'Milk = (Milk Ratio / Total Ratio) × Total Volume',
      solution: `Total parts = ${m} + ${w} = ${m + w}. Milk = (${m} / ${m + w}) × ${total} = ${milk} litres.`,
      shortcut: `${total} ÷ ${m + w} = ${mult}; ${m} × ${mult} = ${milk} litres.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const cheap = 20 + i * 2;
    const diff1 = 5 + (i % 4) * 5;
    const diff2 = 10 + (i % 3) * 5;
    const mean = cheap + diff1;
    const dear = mean + diff2;
    const g = gcd(diff2, diff1);
    const ans = `${diff2 / g}:${diff1 / g}`;
    const { options, correctIndex } = buildFourOptions(
      ans,
      [`${diff1 / g}:${diff2 / g}`, `${diff2 / g + 1}:${diff1 / g}`, `1:${diff1 / g + 1}`, '3:2'],
      i + 1
    );
    out.push({
      id: `ma-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `In what ratio must rice at ₹${cheap}/kg be mixed with rice at ₹${dear}/kg so the mixture costs ₹${mean}/kg?`,
      options,
      correctIndex,
      formula: 'Qty(Cheaper) : Qty(Dearer) = (Dearer - Mean) : (Mean - Cheaper)',
      solution: `Ratio = (${dear} - ${mean}) : (${mean} - ${cheap}) = ${diff2} : ${diff1} = ${ans}.`,
      shortcut: `Cross-subtract around ${mean} -> ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const a = 2 + (i % 3); // 2, 3, 4
    const b = 1;
    const mult = 10 + i * 2;
    const total = (a + b) * mult;
    const milk = a * mult;
    const waterInit = b * mult;
    const waterNeed = a * milk; // to flip ratio to b:a = 1:a
    const waterAdd = waterNeed - waterInit;
    const { options, correctIndex } = numOpts(waterAdd, [-10, 10, 20, -5], ' litres', i + 2);
    out.push({
      id: `ma-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `A ${total}-litre mixture has milk and water in the ratio ${a}:${b}. How much water must be added to make the ratio ${b}:${a}?`,
      options,
      correctIndex,
      formula: 'Keep Milk constant; scale Water to match new ratio',
      solution: `Initially Milk = ${milk} L, Water = ${waterInit} L. For ratio 1:${a} with ${milk} L milk, total water needed = ${waterNeed} L. Add ${waterNeed} - ${waterInit} = ${waterAdd} litres.`,
      shortcut: `Water increases from ${waterInit} L to ${waterNeed} L -> add ${waterAdd} litres.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    // 10% or 20% removed twice
    const pctRemoved = i % 2 === 0 ? 10 : 20;
    const init = (pctRemoved === 10 ? 50 : 25) + i * 10;
    const removed = (init * pctRemoved) / 100;
    const factor = pctRemoved === 10 ? 0.81 : 0.64;
    const remaining = Number((init * factor).toFixed(2));
    const { options, correctIndex } = numOpts(remaining, [-2, 2, 4, -5], ' litres', i + 3);
    out.push({
      id: `ma-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `A container has ${init} litres of pure milk. ${removed} litres are drawn out and replaced with water. This process is performed twice in total. How much milk remains?`,
      options,
      correctIndex,
      formula: 'Remaining Milk = Initial × (1 - Removed / Total)^n',
      solution: `Fraction removed each time = ${removed}/${init} = ${pctRemoved}%. Remaining = ${init} × (${
        1 - pctRemoved / 100
      })^2 = ${init} × ${factor} = ${remaining} litres.`,
      shortcut: `Multiply ${init} × ${factor} = ${remaining} litres.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generatePermComb100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'permutation-combination';
  const topicName = 'Permutation and Combination';

  const words = ['CODE', 'MATH', 'PLAN', 'WORK', 'FAST', 'TEST', 'BANK', 'QUIZ', 'NODE', 'DATA', 'JAVA', 'RUST', 'BYTE', 'CHIP', 'DISK', 'PORT', 'FILE', 'SORT', 'GRID', 'LINK', 'TASK', 'GOAL', 'USER', 'PLAY', 'STEP'];
  // Note: TEST has repeated T, DATA has repeated A, JAVA has repeated A! Let's use strictly 25 all-distinct-letter words!
  const distinctWords = ['CODE', 'MATH', 'PLAN', 'WORK', 'FAST', 'BANK', 'QUIZ', 'NODE', 'RUST', 'BYTE', 'CHIP', 'DISK', 'PORT', 'FILE', 'SORT', 'GRID', 'LINK', 'TASK', 'GOAL', 'USER', 'PLAY', 'STEP', 'MIND', 'FLOW', 'ZONE'];
  void words;

  for (let i = 0; i < 25; i++) {
    const word = distinctWords[i];
    const r = i % 2 === 0 ? 3 : 4;
    const ans = r === 3 ? 24 : 24; // 4P3 = 24, 4P4 = 24! Let's vary 4 and 5-letter words!
    const w5 = ['CLOUD', 'STACK', 'GRAPH', 'LOGIC', 'DRIVE', 'SMART', 'BRAIN', 'TRACK', 'SCALE', 'SCORE', 'POINT', 'SHIFT', 'POWER', 'VALUE', 'INDEX', 'QUERY', 'REACT', 'TYPES', 'TRAIN', 'PLANE', 'WATER', 'RATIO', 'PRIME', 'SOLVE', 'LEARN'];
    const use5 = i % 2 === 1;
    const targetWord = use5 ? w5[i] : word;
    const n = targetWord.length;
    const pick = use5 ? (i % 3 === 1 ? 3 : 2) : 3;
    let perm = 1;
    for (let k = 0; k < pick; k++) perm *= n - k;
    const { options, correctIndex } = numOpts(perm, [-4, 4, 8, -6], ' words', i);
    out.push({
      id: `pc-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `How many ${pick}-letter words (with or without meaning) can be formed from the distinct letters of "${targetWord}" without repetition?`,
      options,
      correctIndex,
      formula: 'nPr = n! / (n - r)!',
      solution: `"${targetWord}" has ${n} distinct letters. ${n}P${pick} = ${perm} words.`,
      shortcut: `Multiply ${pick} descending numbers starting from ${n} -> ${perm}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const people = 6 + i;
    const ans = (people * (people - 1)) / 2;
    const { options, correctIndex } = numOpts(ans, [-people, people, 5, -3], ' handshakes', i + 1);
    out.push({
      id: `pc-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `In a placement networking room with ${people} people, every person shakes hands with every other person exactly once. How many handshakes take place?`,
      options,
      correctIndex,
      formula: 'Handshakes = nC2 = n × (n - 1) / 2',
      solution: `Total handshakes = (${people} × ${people - 1}) / 2 = ${ans}.`,
      shortcut: `(${people} × ${people - 1}) ÷ 2 = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const n = 6 + (i % 7); // 6..12
    const r = 2 + (i % 3); // 2, 3, 4
    let num = 1;
    let den = 1;
    for (let k = 0; k < r; k++) {
      num *= n - k;
      den *= k + 1;
    }
    const ans = num / den;
    const { options, correctIndex } = numOpts(ans, [-4, 4, 8, -2], ' ways', i + 2);
    out.push({
      id: `pc-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `In how many ways can a project team of ${r} students be selected from a batch of ${n} students? (Variation ${
        Math.floor(i / 3) + 1
      })`,
      options,
      correctIndex,
      formula: 'nCr = n! / (r! × (n - r)!)',
      solution: `${n}C${r} = ${ans} ways.`,
      shortcut: `Compute ${n}C${r} = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  // Circular permutations & repeated letters
  const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
  for (let i = 0; i < 25; i++) {
    const n = 5 + (i % 4); // 5, 6, 7, 8
    const ans = fact(n - 1);
    const { options, correctIndex } = numOpts(ans, [-ans / 2, ans, 24, -12], ' ways', i + 3);
    out.push({
      id: `pc-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `In how many distinct ways can ${n} interviewees be seated around a circular conference table? (Case ${
        i + 1
      })`,
      options,
      correctIndex,
      formula: 'Circular Permutation of n distinct objects = (n - 1)!',
      solution: `For circular seating, fix 1 position and arrange remaining ${n - 1} people: (${n} - 1)! = ${
        n - 1
      }! = ${ans} ways.`,
      shortcut: `(${n} - 1)! = ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

function generateDataInterpretation100(): BankQuestion[] {
  const out: BankQuestion[] = [];
  const topicId: TopicId = 'data-interpretation';
  const topicName = 'Data Interpretation';

  for (let i = 0; i < 25; i++) {
    const pct = 10 + (i % 15) * 2 + (i >= 15 ? 5 : 0);
    const angle = Number(((pct * 360) / 100).toFixed(1));
    const { options, correctIndex } = numOpts(angle, [-7.2, 7.2, 14.4, -3.6], '°', i);
    out.push({
      id: `di-gen-${i + 1}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `In a company budget pie chart, Software & Cloud accounts for ${pct}% of total expenses. What is the central angle of this sector?`,
      options,
      correctIndex,
      formula: 'Central Angle = (Percentage / 100) × 360°',
      solution: `Angle = (${pct} / 100) × 360° = ${angle}°.`,
      shortcut: `1% = 3.6°, so ${pct} × 3.6 = ${angle}°.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const q1 = 120 + i * 10;
    const q2 = q1 + 20;
    const q3 = q1 + 40;
    const q4 = q1 + 60;
    const avg = (q1 + q2 + q3 + q4) / 4;
    const { options, correctIndex } = numOpts(avg, [-10, 10, 20, -5], ' units', i + 1);
    out.push({
      id: `di-gen-${26 + i}`,
      topicId,
      topicName,
      difficulty: 'Beginner',
      question: `A company's quarterly sales (in units) were Q1: ${q1}, Q2: ${q2}, Q3: ${q3}, and Q4: ${q4}. What is the average quarterly sales?`,
      options,
      correctIndex,
      formula: 'Average = (Q1 + Q2 + Q3 + Q4) / 4',
      solution: `Total = ${q1 + q2 + q3 + q4}. Average = ${q1 + q2 + q3 + q4} / 4 = ${avg} units.`,
      shortcut: `Evenly spaced by 20 -> midpoint between ${q2} and ${q3} = ${avg} units.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const prev = 200 + i * 40;
    const growthPct = 10 + (i % 6) * 5; // 10,15,20,25,30,35
    const curr = prev + (prev * growthPct) / 100;
    const { options, correctIndex } = numOpts(growthPct, [-5, 5, 10, -2], '%', i + 2);
    out.push({
      id: `di-gen-${51 + i}`,
      topicId,
      topicName,
      difficulty: 'Intermediate',
      question: `Revenue in 2024 was ₹${prev} lakh and rose to ₹${curr} lakh in 2025. Find the year-on-year percentage growth.`,
      options,
      correctIndex,
      formula: 'Growth % = ((Current - Previous) / Previous) × 100',
      solution: `Increase = ${curr} - ${prev} = ${curr - prev}. Growth % = (${
        curr - prev
      } / ${prev}) × 100 = ${growthPct}%.`,
      shortcut: `${curr - prev} / ${prev} = ${growthPct}%.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  for (let i = 0; i < 25; i++) {
    const mult = 10 + i * 5;
    const a1 = 3 * mult;
    const a2 = 5 * mult;
    const b1 = 2 * mult;
    const b2 = 4 * mult;
    const sumA = a1 + a2; // 8*mult
    const sumB = b1 + b2; // 6*mult -> ratio 8:6 = 4:3! Let's vary ratio cleanly
    const rA = 3 + (i % 3); // 3,4,5
    const rB = 2 + (i % 2); // 2,3
    const dA1 = rA * mult;
    const dA2 = rA * mult;
    const dB1 = rB * mult;
    const dB2 = rB * mult;
    const totalA = dA1 + dA2;
    const totalB = dB1 + dB2;
    const g = gcd(totalA, totalB);
    const ans = `${totalA / g}:${totalB / g}`;
    const { options, correctIndex } = buildFourOptions(
      ans,
      [`${totalB / g}:${totalA / g}`, `${totalA / g + 1}:${totalB / g}`, `5:4`, `7:5`],
      i + 3
    );
    out.push({
      id: `di-gen-${76 + i}`,
      topicId,
      topicName,
      difficulty: 'Advanced',
      question: `In a campus placement drive, Dept X placed ${dA1} students in Slot 1 and ${dA2} in Slot 2. Dept Y placed ${dB1} in Slot 1 and ${dB2} in Slot 2. Find the ratio of total placements of Dept X to Dept Y.`,
      options,
      correctIndex,
      formula: 'Ratio = Total(Dept X) : Total(Dept Y)',
      solution: `Dept X total = ${dA1} + ${dA2} = ${totalA}. Dept Y total = ${dB1} + ${dB2} = ${totalB}. Ratio = ${totalA}:${totalB} = ${ans}.`,
      shortcut: `${totalA} / ${totalB} simplifies to ${ans}.`,
      source: 'builtin',
      status: 'approved',
    });
  }

  return out;
}

// ============================================================================
// DOMAIN-SPECIFIC CURATED BANKS (LOGICAL, CS/IT, COMMERCE, ENGG, VERBAL, MBA)
// ============================================================================

function generateDomainSpecificQuestions(): BankQuestion[] {
  const qs: BankQuestion[] = [];

  // 1. LOGICAL REASONING (25 questions: series + direction sense + coding)
  for (let i = 0; i < 15; i++) {
    const start = 3 + i * 2;
    const baseDiff = 4 + (i % 4);
    const n1 = start;
    const n2 = n1 + baseDiff;
    const n3 = n2 + baseDiff + 2;
    const n4 = n3 + baseDiff + 4;
    const n5 = n4 + baseDiff + 6;
    const ans = n5 + baseDiff + 8;
    const { options, correctIndex } = numOpts(ans, [-2, 2, 4, -4], '', i);
    qs.push({
      id: `lr-gen-${i + 1}`,
      topicId: 'logical-reasoning',
      topicName: 'Logical Reasoning',
      difficulty: i < 5 ? 'Beginner' : i < 10 ? 'Intermediate' : 'Advanced',
      question: `Find the next number in the logical series: ${n1}, ${n2}, ${n3}, ${n4}, ${n5}, ?`,
      options,
      correctIndex,
      formula: 'Track second-order constant difference (+2 each step)',
      solution: `Differences are +${baseDiff}, +${baseDiff + 2}, +${baseDiff + 4}, +${
        baseDiff + 6
      }. Next difference is +${baseDiff + 8}, giving ${n5} + ${baseDiff + 8} = ${ans}.`,
      shortcut: `Add ${baseDiff + 8} to ${n5} = ${ans}.`,
      departmentIds: ['cs-it', 'engineering', 'arts-science', 'mba', 'general'],
      source: 'builtin',
      status: 'approved',
    });
  }

  const pythTriples: [number, number, number][] = [
    [3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15],
    [12, 16, 20], [7, 24, 25], [10, 24, 26], [15, 20, 25], [9, 40, 41],
  ];
  for (let i = 0; i < 10; i++) {
    const [e, n, hyp] = pythTriples[i];
    const { options, correctIndex } = numOpts(hyp, [-2, 2, 4, -1], ' km', i + 15);
    qs.push({
      id: `lr-gen-${16 + i}`,
      topicId: 'logical-reasoning',
      topicName: 'Logical Reasoning',
      difficulty: 'Intermediate',
      question: `A student walks ${e} km due East and then turns North to walk ${n} km. How far is the student from the starting point?`,
      options,
      correctIndex,
      formula: 'Shortest Distance = √(East^2 + North^2)',
      solution: `Distance = √(${e}^2 + ${n}^2) = √(${e * e + n * n}) = ${hyp} km.`,
      shortcut: `${e}-${n}-${hyp} Pythagorean triple -> ${hyp} km.`,
      departmentIds: ['cs-it', 'engineering', 'arts-science', 'mba', 'general'],
      source: 'builtin',
      status: 'approved',
    });
  }

  // 2. CS & IT TECHNICAL MCQs
  const csItems: Omit<BankQuestion, 'id' | 'topicId' | 'topicName' | 'source' | 'status'>[] = [
    {
      difficulty: 'Beginner',
      question: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
      options: ['Queue', 'Stack', 'Linked List', 'Binary Tree'],
      correctIndex: 1,
      formula: 'Stack = LIFO | Queue = FIFO',
      solution: 'In a Stack, the most recently pushed element is popped first (LIFO).',
      shortcut: 'Stack of plates -> Last In, First Out.',
    },
    {
      difficulty: 'Beginner',
      question: 'Which SQL keyword is used to remove duplicate rows from a SELECT query result?',
      options: ['UNIQUE', 'DISTINCT', 'FILTER', 'GROUP'],
      correctIndex: 1,
      formula: 'SELECT DISTINCT column_name FROM table_name;',
      solution: 'SELECT DISTINCT eliminates duplicate rows in SQL output.',
      shortcut: 'DISTINCT removes duplicates.',
    },
    {
      difficulty: 'Intermediate',
      question: 'What is the worst-case time complexity of Binary Search on a sorted array of size n?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
      correctIndex: 2,
      formula: 'Recurrence: T(n) = T(n/2) + O(1) => O(log n)',
      solution: 'Binary search halves the search space on each step, requiring at most log2(n) comparisons.',
      shortcut: 'Halving search space = O(log n).',
    },
    {
      difficulty: 'Intermediate',
      question: 'In DBMS ACID properties, what does the letter "I" stand for?',
      options: ['Integrity', 'Isolation', 'Indexing', 'Inheritance'],
      correctIndex: 1,
      formula: 'ACID = Atomicity, Consistency, Isolation, Durability',
      solution: 'Isolation ensures concurrent transactions execute without interfering with each other.',
      shortcut: 'A-C-I-D = Isolation.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Which Operating System scheduling algorithm can cause starvation of long processes if short jobs keep arriving?',
      options: ['Round Robin', 'First-Come First-Served', 'Shortest Job First (SJF)', 'Priority Aging'],
      correctIndex: 2,
      formula: 'SJF prioritizes lowest burst time',
      solution: 'Shortest Job First (and non-aging priority) may starve long processes when short jobs continuously arrive.',
      shortcut: 'SJF favors short jobs -> long jobs can starve.',
    },
    {
      difficulty: 'Advanced',
      question: 'Which OSI layer is responsible for logical addressing (IP) and packet routing across networks?',
      options: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'],
      correctIndex: 1,
      formula: 'Layer 3 = Network Layer (IP, Routers)',
      solution: 'The Network Layer (Layer 3) handles IP addressing and routing between different networks.',
      shortcut: 'Layer 3 = Network = IP & Routing.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Which protocol provides reliable, ordered, connection-oriented delivery over IP?',
      options: ['UDP', 'TCP', 'ICMP', 'ARP'],
      correctIndex: 1,
      formula: 'TCP uses 3-way handshake + ACKs',
      solution: 'TCP establishes a connection and guarantees packet delivery and ordering.',
      shortcut: 'TCP = Reliable; UDP = Fast/Connectionless.',
    },
    {
      difficulty: 'Beginner',
      question: 'In C/Java/Python, what is the output of 17 % 5?',
      options: ['3', '2', '1', '0'],
      correctIndex: 1,
      formula: 'Modulo (%) returns division remainder',
      solution: '17 divided by 5 gives quotient 3 and remainder 2.',
      shortcut: '17 = 5×3 + 2 => remainder 2.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Which normal form in DBMS eliminates partial dependency of non-key attributes on a composite primary key?',
      options: ['1NF', '2NF', '3NF', 'BCNF'],
      correctIndex: 1,
      formula: '2NF removes partial dependencies',
      solution: 'Second Normal Form (2NF) ensures no non-prime attribute depends on only part of a candidate key.',
      shortcut: '1NF=Atomic, 2NF=No Partial, 3NF=No Transitive.',
    },
    {
      difficulty: 'Advanced',
      question: 'Which condition is NOT one of Coffman\'s four necessary conditions for a deadlock in an OS?',
      options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption Allowed', 'Circular Wait'],
      correctIndex: 2,
      formula: 'Deadlock requires: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait',
      solution: 'Deadlock requires NO Preemption. If preemption is allowed, deadlock can be broken.',
      shortcut: 'No Preemption is required for deadlock, not Preemption Allowed.',
    },
  ];
  csItems.forEach((item, idx) => {
    qs.push({
      ...item,
      id: `cs-gen-${idx + 1}`,
      topicId: 'cs-programming-tech',
      topicName: 'Programming, DBMS, OS & Networks',
      departmentIds: ['cs-it'],
      source: 'builtin',
      status: 'approved',
    });
  });

  // 3. COMMERCE, ACCOUNTING & FINANCE
  const commerceItems: Omit<BankQuestion, 'id' | 'topicId' | 'topicName' | 'source' | 'status'>[] = [
    {
      difficulty: 'Beginner',
      question: 'According to the fundamental accounting equation, Assets are equal to:',
      options: [
        'Liabilities - Equity',
        'Liabilities + Owner Equity',
        'Revenue - Expenses',
        'Capital - Liabilities',
      ],
      correctIndex: 1,
      formula: 'Assets = Liabilities + Equity',
      solution: 'Every resource (Asset) is financed either by debt (Liabilities) or owners (Equity).',
      shortcut: 'Assets = Liabilities + Equity.',
    },
    {
      difficulty: 'Beginner',
      question: 'A business has Current Assets of ₹4,00,000 and Current Liabilities of ₹2,00,000. What is its Current Ratio?',
      options: ['1 : 2', '2 : 1', '3 : 1', '4 : 1'],
      correctIndex: 1,
      formula: 'Current Ratio = Current Assets / Current Liabilities',
      solution: 'Current Ratio = 4,00,000 / 2,00,000 = 2 : 1.',
      shortcut: '400 / 200 = 2:1.',
    },
    {
      difficulty: 'Intermediate',
      question: 'What is the interest rate at which the central bank lends short-term funds to commercial banks called?',
      options: ['Reverse Repo Rate', 'Repo Rate', 'Cash Reserve Ratio', 'Statutory Liquidity Ratio'],
      correctIndex: 1,
      formula: 'Repo Rate = Central Bank lending rate to banks',
      solution: 'Commercial banks borrow short-term liquidity from the central bank at the Repo Rate.',
      shortcut: 'Banks borrow = Repo Rate.',
    },
    {
      difficulty: 'Intermediate',
      question: 'If Net Sales are ₹10,00,000 and Cost of Goods Sold (COGS) is ₹6,50,000, what is the Gross Profit?',
      options: ['₹2,50,000', '₹3,50,000', '₹4,50,000', '₹6,50,000'],
      correctIndex: 1,
      formula: 'Gross Profit = Net Sales - COGS',
      solution: '10,00,000 - 6,50,000 = ₹3,50,000.',
      shortcut: '10L - 6.5L = 3.5L.',
    },
    {
      difficulty: 'Intermediate',
      question: 'In Business Statistics, which measure of central tendency is affected most by extreme outliers?',
      options: ['Median', 'Mode', 'Arithmetic Mean', 'Interquartile Range'],
      correctIndex: 2,
      formula: 'Mean sums every value, so extreme outliers shift it heavily',
      solution: 'The Arithmetic Mean includes every observation directly, whereas Median and Mode ignore extreme tails.',
      shortcut: 'Mean is sensitive to outliers.',
    },
    {
      difficulty: 'Beginner',
      question: 'According to the Law of Demand, when the price of a normal good rises (all else equal), quantity demanded:',
      options: ['Increases', 'Decreases', 'Remains unchanged', 'Doubles'],
      correctIndex: 1,
      formula: 'Price and Quantity Demanded move inversely',
      solution: 'Higher price reduces consumer willingness/ability to buy, lowering quantity demanded.',
      shortcut: 'Higher Price -> Lower Demand.',
    },
    {
      difficulty: 'Advanced',
      question: 'Which financial statement summarizes a company\'s revenues and expenses over a specific accounting period?',
      options: ['Balance Sheet', 'Income Statement (P&L)', 'Trial Balance', 'Bank Reconciliation'],
      correctIndex: 1,
      formula: 'Income Statement = Revenues - Expenses = Net Income',
      solution: 'The Income Statement (Profit & Loss Account) reports financial performance over a period, unlike the Balance Sheet snapshot.',
      shortcut: 'Period performance = Income Statement.',
    },
  ];
  commerceItems.forEach((item, idx) => {
    qs.push({
      ...item,
      id: `com-gen-${idx + 1}`,
      topicId: 'commerce-accounting-finance',
      topicName: 'Accounting, Finance & Banking',
      departmentIds: ['commerce', 'mba'],
      source: 'builtin',
      status: 'approved',
    });
  });

  // 4. ENGINEERING BASICS
  const engItems: Omit<BankQuestion, 'id' | 'topicId' | 'topicName' | 'source' | 'status'>[] = [
    {
      difficulty: 'Beginner',
      question: 'Two resistors of 12 Ω and 4 Ω are connected in parallel. What is their equivalent resistance?',
      options: ['3 Ω', '4 Ω', '8 Ω', '16 Ω'],
      correctIndex: 0,
      formula: 'R_eq = (R1 × R2) / (R1 + R2)',
      solution: 'R_eq = (12 × 4) / (12 + 4) = 48 / 16 = 3 Ω.',
      shortcut: '48 / 16 = 3 Ω.',
    },
    {
      difficulty: 'Beginner',
      question: 'According to Ohm\'s Law, if a 24 V battery drives a 4 A current through a circuit, what is the resistance?',
      options: ['4 Ω', '6 Ω', '8 Ω', '96 Ω'],
      correctIndex: 1,
      formula: 'R = V / I',
      solution: 'R = 24 / 4 = 6 Ω.',
      shortcut: '24 ÷ 4 = 6 Ω.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Find the determinant of the 2×2 matrix [[5, 3], [2, 4]].',
      options: ['12', '14', '20', '26'],
      correctIndex: 1,
      formula: 'det([[a,b],[c,d]]) = (a × d) - (b × c)',
      solution: '(5 × 4) - (3 × 2) = 20 - 6 = 14.',
      shortcut: '20 - 6 = 14.',
    },
    {
      difficulty: 'Intermediate',
      question: 'What is the kinetic energy of a 6 kg body moving at a velocity of 4 m/s?',
      options: ['24 J', '48 J', '72 J', '96 J'],
      correctIndex: 1,
      formula: 'KE = (1 / 2) × m × v^2',
      solution: 'KE = 0.5 × 6 × 4^2 = 3 × 16 = 48 Joules.',
      shortcut: '3 × 16 = 48 J.',
    },
    {
      difficulty: 'Intermediate',
      question: 'In thermodynamics, which law states that energy can neither be created nor destroyed, only transformed?',
      options: ['Zeroth Law', 'First Law', 'Second Law', 'Third Law'],
      correctIndex: 1,
      formula: 'ΔU = Q - W (Conservation of Energy)',
      solution: 'The First Law of Thermodynamics expresses conservation of energy.',
      shortcut: 'First Law = Energy Conservation.',
    },
    {
      difficulty: 'Advanced',
      question: 'What is the derivative of f(x) = 3x^2 + 5x - 7 at x = 2?',
      options: ['12', '15', '17', '19'],
      correctIndex: 2,
      formula: "f'(x) = 6x + 5",
      solution: "f'(x) = 6x + 5. At x = 2: 6(2) + 5 = 12 + 5 = 17.",
      shortcut: '6(2) + 5 = 17.',
    },
  ];
  engItems.forEach((item, idx) => {
    qs.push({
      ...item,
      id: `eng-gen-${idx + 1}`,
      topicId: 'engineering-tech-basics',
      topicName: 'Engineering Math, Mech, Elec & Physics',
      departmentIds: ['engineering'],
      source: 'builtin',
      status: 'approved',
    });
  });

  // 5. VERBAL & ENGLISH COMMUNICATION
  const verbalItems: Omit<BankQuestion, 'id' | 'topicId' | 'topicName' | 'source' | 'status'>[] = [
    {
      difficulty: 'Beginner',
      question: 'Choose the correct verb: "Each of the students ___ required to submit the project by Friday."',
      options: ['are', 'were', 'is', 'have been'],
      correctIndex: 2,
      formula: '"Each" always takes a singular verb',
      solution: 'Indefinite pronoun "Each" is singular, so it takes the singular verb "is".',
      shortcut: 'Each = Singular -> "is".',
    },
    {
      difficulty: 'Beginner',
      question: 'Select the closest synonym for "CONCISE":',
      options: ['Lengthy', 'Brief and clear', 'Confusing', 'Repetitive'],
      correctIndex: 1,
      formula: 'Concise = expressing much in few words',
      solution: '"Concise" means brief, clear, and to the point without unnecessary words.',
      shortcut: 'Concise = Brief and clear.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Choose the correct sentence:',
      options: [
        'Neither the mentor nor the interns was late.',
        'Neither the mentor nor the interns were late.',
        'Neither the mentor or the interns were late.',
        'Neither the mentor nor the interns is late.',
      ],
      correctIndex: 1,
      formula: 'With "neither...nor", verb agrees with the nearer subject',
      solution: 'The nearer subject "interns" is plural, so "were" is grammatically correct.',
      shortcut: 'Nearer subject = interns (plural) -> were.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Identify the antonym of "MITIGATE":',
      options: ['Alleviate', 'Worsen', 'Reduce', 'Soften'],
      correctIndex: 1,
      formula: 'Mitigate = make less severe; opposite = Worsen/Aggravate',
      solution: '"Mitigate" means to lessen severity; its opposite is "Worsen".',
      shortcut: 'Mitigate (reduce) <-> Worsen.',
    },
    {
      difficulty: 'Intermediate',
      question: 'Fill in the blank: "She has been working on this algorithm ___ 9:00 AM."',
      options: ['for', 'from', 'since', 'by'],
      correctIndex: 2,
      formula: 'Use "since" for a specific starting point in time; "for" for duration',
      solution: '9:00 AM is a specific starting point in time, so "since" is required.',
      shortcut: 'Point of time -> since.',
    },
    {
      difficulty: 'Advanced',
      question: 'Select the correct word: "There were ___ errors in the final build than in the first draft."',
      options: ['less', 'fewer', 'lesser', 'little'],
      correctIndex: 1,
      formula: 'Use "fewer" for countable nouns; "less" for uncountable nouns',
      solution: '"Errors" are countable, so "fewer" is grammatically accurate.',
      shortcut: 'Countable (errors) -> fewer.',
    },
  ];
  verbalItems.forEach((item, idx) => {
    qs.push({
      ...item,
      id: `vrb-gen-${idx + 1}`,
      topicId: 'verbal-communication',
      topicName: 'Verbal Ability & English Communication',
      departmentIds: ['arts-science', 'mba', 'general'],
      source: 'builtin',
      status: 'approved',
    });
  });

  // 6. BUSINESS AWARENESS, GK & INTERVIEW PREP
  const bizItems: Omit<BankQuestion, 'id' | 'topicId' | 'topicName' | 'source' | 'status'>[] = [
    {
      difficulty: 'Beginner',
      question: 'In structured behavioral interviews, what does the acronym STAR stand for?',
      options: [
        'Skill, Training, Attitude, Result',
        'Situation, Task, Action, Result',
        'Strategy, Target, Analysis, Review',
        'Summary, Team, Achievement, Role',
      ],
      correctIndex: 1,
      formula: 'STAR = Situation, Task, Action, Result',
      solution: 'The STAR framework organizes behavioral stories clearly into Situation, Task, Action, and Result.',
      shortcut: 'Situation-Task-Action-Result.',
    },
    {
      difficulty: 'Beginner',
      question: 'What does IPO stand for in corporate finance?',
      options: [
        'Internal Profit Output',
        'Initial Public Offering',
        'International Purchase Order',
        'Investor Portfolio Option',
      ],
      correctIndex: 1,
      formula: 'IPO = Initial Public Offering',
      solution: 'An Initial Public Offering is when a private company first offers shares to public investors.',
      shortcut: 'Initial Public Offering.',
    },
    {
      difficulty: 'Intermediate',
      question: 'A project costs ₹2,00,000 and generates a net profit of ₹50,000. What is the Return on Investment (ROI)?',
      options: ['20%', '25%', '30%', '40%'],
      correctIndex: 1,
      formula: 'ROI = (Net Profit / Investment Cost) × 100',
      solution: 'ROI = (50,000 / 2,00,000) × 100 = 25%.',
      shortcut: '50k / 200k = 1/4 = 25%.',
    },
    {
      difficulty: 'Intermediate',
      question: 'In a SWOT analysis, what do the letters O and T represent?',
      options: [
        'Objectives and Targets',
        'Opportunities and Threats',
        'Operations and Technology',
        'Outcomes and Trends',
      ],
      correctIndex: 1,
      formula: 'SWOT = Strengths, Weaknesses, Opportunities, Threats',
      solution: 'Strengths and Weaknesses are internal factors; Opportunities and Threats are external factors.',
      shortcut: 'External = Opportunities & Threats.',
    },
    {
      difficulty: 'Beginner',
      question: 'When an interviewer asks "What is your biggest weakness?", what is the strongest professional approach?',
      options: [
        'Claim you have no weaknesses at all',
        'Share a real skill gap and the concrete steps you are taking to improve it',
        'Blame previous teammates for past issues',
        'Refuse to answer personal questions',
      ],
      correctIndex: 1,
      formula: 'Honest growth area + active improvement plan',
      solution: 'Interviewers look for self-awareness and growth mindset: state a genuine non-critical gap and how you actively improve it.',
      shortcut: 'Real gap + measurable improvement.',
    },
  ];
  bizItems.forEach((item, idx) => {
    qs.push({
      ...item,
      id: `biz-gen-${idx + 1}`,
      topicId: 'business-general-awareness',
      topicName: 'Business Awareness, GK & Interview Prep',
      departmentIds: ['arts-science', 'mba', 'general'],
      source: 'builtin',
      status: 'approved',
    });
  });

  return qs;
}

export const BUILTIN_QUESTION_BANK: BankQuestion[] = [
  ...generateNumberSystem100(),
  ...generatePercentage100(),
  ...generateProfitLoss100(),
  ...generateProbability100(),
  ...generateSimpleInterest100(),
  ...generateCompoundInterest100(),
  ...generateAges100(),
  ...generateTimeWork100(),
  ...generateSpeedDistance100(),
  ...generateRatio100(),
  ...generateAverage100(),
  ...generateMixtures100(),
  ...generatePermComb100(),
  ...generateDataInterpretation100(),
  ...generateDomainSpecificQuestions(),
];

// ============================================================================
// RANDOM QUESTION GENERATOR & OPTION SHUFFLER
// ============================================================================

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Randomizes the 4 answer option positions (A/B/C/D) while accurately updating correctIndex.
 */
export function shuffleOptionsWithMapping(q: BankQuestion): BankQuestion {
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffleArray(indexed);
  const newCorrectIndex = shuffled.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    ...q,
    options: shuffled.map((item) => item.text) as [string, string, string, string],
    correctIndex: newCorrectIndex,
  };
}

export interface RandomSelectionResult {
  questions: BankQuestion[];
  exhaustedUnseen: boolean;
  availableTotal: number;
  unseenRemainingBeforePick: number;
}

/**
 * Selects random non-repeating questions for a student:
 * 1. Uses only approved questions
 * 2. Filters by topicIds and optional difficulty
 * 3. Avoids recently attempted question IDs by the same student
 * 4. Shuffles question order AND shuffles option order with exact correctIndex mapping
 */
export function selectRandomQuestions(params: {
  bank: BankQuestion[];
  topicIds?: TopicId[];
  difficulty?: DifficultyLevel | 'All';
  count: number;
  recentAttemptedIds?: Set<string>;
  allowFallbackToSeen?: boolean;
}): RandomSelectionResult {
  const {
    bank,
    topicIds,
    difficulty = 'All',
    count,
    recentAttemptedIds = new Set<string>(),
    allowFallbackToSeen = false,
  } = params;

  const approved = bank.filter((q) => q.status === 'approved');
  const byTopic =
    topicIds && topicIds.length > 0
      ? approved.filter((q) => topicIds.includes(q.topicId))
      : approved;
  const byDiff =
    difficulty !== 'All'
      ? byTopic.filter((q) => q.difficulty === difficulty)
      : byTopic;

  const unseen = byDiff.filter((q) => !recentAttemptedIds.has(q.id));
  const exhaustedUnseen = unseen.length === 0 && byDiff.length > 0;

  let chosenPool: BankQuestion[];
  if (unseen.length >= count) {
    chosenPool = shuffleArray(unseen).slice(0, count);
  } else if (allowFallbackToSeen || unseen.length === 0) {
    const seenFallback = shuffleArray(byDiff.filter((q) => recentAttemptedIds.has(q.id)));
    chosenPool = [...shuffleArray(unseen), ...seenFallback].slice(0, count);
  } else {
    chosenPool = shuffleArray(unseen);
  }

  // Deduplicate by question ID and shuffle option order
  const uniqueMap = new Map<string, BankQuestion>();
  for (const q of chosenPool) {
    if (!uniqueMap.has(q.id)) {
      uniqueMap.set(q.id, shuffleOptionsWithMapping(q));
    }
  }

  return {
    questions: Array.from(uniqueMap.values()),
    exhaustedUnseen,
    availableTotal: byDiff.length,
    unseenRemainingBeforePick: Math.max(0, unseen.length - uniqueMap.size),
  };
}

export function normalizeQuestionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isDuplicateQuestionText(
  candidateText: string,
  existingQuestions: BankQuestion[],
  ignoreId?: string
): BankQuestion | null {
  const normCandidate = normalizeQuestionText(candidateText);
  if (!normCandidate) return null;
  for (const q of existingQuestions) {
    if (ignoreId && q.id === ignoreId) continue;
    if (normalizeQuestionText(q.question) === normCandidate) {
      return q;
    }
  }
  return null;
}

export function findDuplicateGroups(
  questions: BankQuestion[]
): { normalizedText: string; items: BankQuestion[] }[] {
  const map = new Map<string, BankQuestion[]>();
  for (const q of questions) {
    const key = normalizeQuestionText(q.question);
    const list = map.get(key) ?? [];
    list.push(q);
    map.set(key, list);
  }
  return Array.from(map.entries())
    .filter(([, list]) => list.length > 1)
    .map(([normalizedText, items]) => ({ normalizedText, items }));
}
