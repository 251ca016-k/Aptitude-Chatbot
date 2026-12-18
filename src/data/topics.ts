import type { AptitudeTopic } from '../types/aptitude';

export const APTITUDE_TOPICS: AptitudeTopic[] = [
  {
    id: 'percentage',
    title: 'Percentage',
    shortTitle: 'Percentage',
    summary: 'Express quantities out of 100, calculate successive changes, and compare relative values fast.',
    placementWeight: 'High',
    concepts: [
      'Percent means "per hundred". x% equals x / 100.',
      'To convert a fraction to a percentage, multiply by 100. Example: 1/4 = 25%, 1/8 = 12.5%.',
      'Always identify the base value (the number after "of" or "than") before dividing.',
      'Successive percentage changes cannot simply be added; the second change applies on the new value.',
    ],
    formulas: [
      { label: 'Percentage Change', expression: '((New Value - Old Value) / Old Value) × 100' },
      { label: 'Successive Change (a%, b%)', expression: 'a + b + (a × b) / 100' },
      { label: 'If A is x% more than B', expression: 'B is [x / (100 + x)] × 100% less than A' },
      { label: 'Fraction Equivalents', expression: '1/2=50%, 1/3=33.33%, 1/4=25%, 1/5=20%, 1/8=12.5%' },
    ],
    examples: [
      {
        problem: 'A laptop price increases by 20% and then decreases by 20%. Find the net percentage change.',
        solution: 'Let initial price = 100. After 20% increase = 120. After 20% decrease on 120 = 120 - 24 = 96. Net change = 96 - 100 = -4%.',
        shortcut: 'Using a + b + ab/100 = +20 - 20 + (20 × -20)/100 = -4% (4% decrease).',
        answer: '4% decrease',
      },
      {
        problem: 'If 35% of a number is 140, what is 60% of that number?',
        solution: '35% of N = 140 => N = (140 × 100) / 35 = 400. Now 60% of 400 = 0.6 × 400 = 240.',
        shortcut: 'Direct ratio: (140 / 35) × 60 = 4 × 60 = 240.',
        answer: '240',
      },
    ],
  },
  {
    id: 'profit-loss',
    title: 'Profit and Loss',
    shortTitle: 'Profit & Loss',
    summary: 'Master cost price, selling price, marked price, discounts, and dishonest dealer problems.',
    placementWeight: 'High',
    concepts: [
      'Cost Price (CP) is the buying price; Selling Price (SP) is the price at which an item is sold.',
      'Profit or Loss percentage is ALWAYS calculated on Cost Price unless explicitly stated otherwise.',
      'Discount percentage is ALWAYS calculated on Marked Price (MP).',
      'When SP > CP there is profit; when CP > SP there is loss.',
    ],
    formulas: [
      { label: 'Profit %', expression: '((SP - CP) / CP) × 100' },
      { label: 'Loss %', expression: '((CP - SP) / CP) × 100' },
      { label: 'SP from Profit %', expression: 'SP = CP × (100 + Profit%) / 100' },
      { label: 'SP from Marked Price', expression: 'SP = MP × (100 - Discount%) / 100' },
    ],
    examples: [
      {
        problem: 'A trader buys a phone for ₹12,000 and sells it for ₹15,000. What is the profit percentage?',
        solution: 'Profit = SP - CP = 15,000 - 12,000 = ₹3,000. Profit% = (3,000 / 12,000) × 100 = 25%.',
        shortcut: 'Ratio CP:SP = 12:15 = 4:5. Profit is 1/4 = 25%.',
        answer: '25%',
      },
      {
        problem: 'An article marked at ₹800 is sold at 15% discount. Find the selling price.',
        solution: 'Discount = 15% of 800 = ₹120. SP = 800 - 120 = ₹680.',
        shortcut: 'SP = 800 × 0.85 = ₹680.',
        answer: '₹680',
      },
    ],
  },
  {
    id: 'probability',
    title: 'Probability',
    shortTitle: 'Probability',
    summary: 'Compute outcomes for coins, dice, cards, and balls using combinations and complementary events.',
    placementWeight: 'High',
    concepts: [
      'Probability always lies between 0 (impossible event) and 1 (certain event).',
      'Sum of probability of happening and not happening is 1: P(E) + P(not E) = 1.',
      'For "at least one" questions, calculate 1 - P(none) for fast accuracy.',
      'A standard deck has 52 cards: 4 suits (13 each), 26 red, 26 black, 12 face cards.',
    ],
    formulas: [
      { label: 'Basic Probability', expression: 'P(E) = Favorable Outcomes / Total Outcomes' },
      { label: 'Combinations nCr', expression: 'n! / (r! × (n - r)!)' },
      { label: 'Independent Events', expression: 'P(A and B) = P(A) × P(B)' },
      { label: 'Complementary Rule', expression: 'P(At least one) = 1 - P(None)' },
    ],
    examples: [
      {
        problem: 'Two fair dice are thrown together. What is the probability of getting a sum of 9?',
        solution: 'Total outcomes = 6 × 6 = 36. Pairs summing to 9: (3,6), (4,5), (5,4), (6,3) -> 4 outcomes. P = 4/36 = 1/9.',
        shortcut: 'For sum 9 on two dice, count ways from 6 downwards: 13 - 9 = 4 ways -> 4/36 = 1/9.',
        answer: '1/9',
      },
      {
        problem: 'A bag has 4 red and 6 blue balls. One ball is drawn at random. Find probability it is red.',
        solution: 'Total balls = 4 + 6 = 10. Red balls = 4. P(Red) = 4/10 = 2/5.',
        shortcut: '4 out of 10 = 2/5 (or 0.4).',
        answer: '2/5',
      },
    ],
  },
  {
    id: 'simple-interest',
    title: 'Simple Interest',
    shortTitle: 'Simple Interest',
    summary: 'Calculate interest earned evenly every year on the original principal amount.',
    placementWeight: 'Medium',
    concepts: [
      'Simple Interest (SI) is calculated only on the original Principal (P) for the entire duration.',
      'Interest earned every year remains constant.',
      'Total Amount (A) returned = Principal + Simple Interest.',
      'If time is given in months, divide by 12; if in days, divide by 365.',
    ],
    formulas: [
      { label: 'Simple Interest', expression: 'SI = (P × R × T) / 100' },
      { label: 'Total Amount', expression: 'A = P + SI = P × (1 + (R × T) / 100)' },
      { label: 'Rate of Interest', expression: 'R = (SI × 100) / (P × T)' },
      { label: 'Time Period', expression: 'T = (SI × 100) / (P × R)' },
    ],
    examples: [
      {
        problem: 'Find the simple interest on ₹5,000 at 8% per annum for 3 years.',
        solution: 'SI = (5000 × 8 × 3) / 100 = 50 × 24 = ₹1,200.',
        shortcut: 'Total interest rate = 8% × 3 = 24%. 24% of 5,000 = ₹1,200.',
        answer: '₹1,200',
      },
      {
        problem: 'In how many years will a sum double itself at 10% per annum simple interest?',
        solution: 'To double, SI must equal P. So P = (P × 10 × T) / 100 => T = 100 / 10 = 10 years.',
        shortcut: 'Years to become n times = ((n - 1) × 100) / R = (1 × 100) / 10 = 10 years.',
        answer: '10 years',
      },
    ],
  },
  {
    id: 'compound-interest',
    title: 'Compound Interest',
    shortTitle: 'Compound Interest',
    summary: 'Solve compounding growth, half-yearly rates, and CI minus SI difference questions.',
    placementWeight: 'High',
    concepts: [
      'In Compound Interest (CI), interest is added to the principal after each compounding period.',
      'For half-yearly compounding, double the time (2n) and halve the rate (R/2).',
      'For quarterly compounding, multiply time by 4 (4n) and divide rate by 4 (R/4).',
      'For 1 year compounded annually, CI equals SI.',
    ],
    formulas: [
      { label: 'Amount (Annual)', expression: 'A = P × (1 + R / 100)^T' },
      { label: 'Compound Interest', expression: 'CI = A - P' },
      { label: 'CI - SI (2 Years)', expression: 'Difference = P × (R / 100)^2' },
      { label: 'Effective 2-Year Rate', expression: '2R + (R^2 / 100)%' },
    ],
    examples: [
      {
        problem: 'Find the compound interest on ₹10,000 at 10% per annum for 2 years compounded annually.',
        solution: 'A = 10000 × (1.1)^2 = 10000 × 1.21 = ₹12,100. CI = 12,100 - 10,000 = ₹2,100.',
        shortcut: 'Effective 2-year rate at 10% = 10 + 10 + (10×10)/100 = 21%. 21% of 10,000 = ₹2,100.',
        answer: '₹2,100',
      },
      {
        problem: 'What is the difference between CI and SI on ₹5,000 at 10% p.a. for 2 years?',
        solution: 'SI = (5000 × 10 × 2)/100 = ₹1,000. CI = 5000 × 0.21 = ₹1,050. Difference = ₹50.',
        shortcut: 'Difference = P × (R/100)^2 = 5000 × (1/10)^2 = 5000 / 100 = ₹50.',
        answer: '₹50',
      },
    ],
  },
  {
    id: 'problems-on-ages',
    title: 'Problems on Ages',
    shortTitle: 'Ages',
    summary: 'Translate past, present, and future age ratios into quick linear equations.',
    placementWeight: 'Medium',
    concepts: [
      'The age difference between two people NEVER changes over time.',
      'If present age is x, age n years ago was (x - n) and age n years hence will be (x + n).',
      'Align ratio differences carefully by multiplying ratios so the difference stays constant.',
    ],
    formulas: [
      { label: 'Past Age (n yrs ago)', expression: 'Present Age - n' },
      { label: 'Future Age (n yrs later)', expression: 'Present Age + n' },
      { label: 'Constant Difference', expression: 'Age(A) - Age(B) = Constant across all years' },
    ],
    examples: [
      {
        problem: 'Present ages of A and B are in ratio 4:5. After 6 years, the ratio becomes 5:6. Find A\'s present age.',
        solution: 'Let ages be 4x and 5x. (4x + 6)/(5x + 6) = 5/6 => 24x + 36 = 25x + 30 => x = 6. A = 4 × 6 = 24 years.',
        shortcut: 'Both ratios increase by 1 unit (4->5, 5->6) in 6 years. So 1 unit = 6 years. A = 4 × 6 = 24.',
        answer: '24 years',
      },
      {
        problem: 'Father is 3 times as old as his son. After 12 years, he will be twice as old. Find son\'s present age.',
        solution: 'Let son = x, father = 3x. After 12 years: 3x + 12 = 2(x + 12) => 3x + 12 = 2x + 24 => x = 12 years.',
        shortcut: 'Test options or equate difference: 3x - x = 2x; later 2:1 scaled by 2 gives 4:2 -> +1 unit = 12 yrs.',
        answer: '12 years',
      },
    ],
  },
  {
    id: 'time-and-work',
    title: 'Time and Work',
    shortTitle: 'Time & Work',
    summary: 'Solve combined efficiency, pipes & cisterns, and man-days problems using LCM units.',
    placementWeight: 'High',
    concepts: [
      'Work rate (efficiency) and Time taken are inversely proportional.',
      'If A finishes work in n days, A\'s 1-day work = 1/n.',
      'Using the LCM of days as "Total Work Units" avoids fractions and makes calculations super fast.',
    ],
    formulas: [
      { label: '1-Day Work', expression: 'Work per day = 1 / Total Days' },
      { label: 'A + B Combined Time', expression: '(A × B) / (A + B) days' },
      { label: 'Chain Rule (MDH)', expression: '(M1 × D1 × H1) / W1 = (M2 × D2 × H2) / W2' },
    ],
    examples: [
      {
        problem: 'A can finish a task in 12 days and B in 15 days. How long will they take working together?',
        solution: 'LCM(12, 15) = 60 units. A does 5 units/day, B does 4 units/day. Together = 9 units/day. Time = 60 / 9 = 6⅔ days.',
        shortcut: '(12 × 15) / (12 + 15) = 180 / 27 = 20 / 3 = 6.67 days.',
        answer: '20/3 days (6⅔ days)',
      },
      {
        problem: 'If 12 workers build a wall in 10 days, how many days will 15 workers take?',
        solution: 'Total man-days = 12 × 10 = 120. Days for 15 workers = 120 / 15 = 8 days.',
        shortcut: 'M1 × D1 = M2 × D2 => 12 × 10 = 15 × D2 => D2 = 8 days.',
        answer: '8 days',
      },
    ],
  },
  {
    id: 'time-speed-distance',
    title: 'Time, Speed and Distance',
    shortTitle: 'Speed & Distance',
    summary: 'Handle unit conversions, relative speed, trains, boats, and average speed questions.',
    placementWeight: 'High',
    concepts: [
      'Convert km/h to m/s by multiplying by 5/18. Convert m/s to km/h by multiplying by 18/5.',
      'Relative speed: Add speeds when moving in opposite directions; subtract when moving in the same direction.',
      'Average speed is Total Distance / Total Time, NOT the simple average of two speeds.',
    ],
    formulas: [
      { label: 'Core Relation', expression: 'Distance = Speed × Time' },
      { label: 'Unit Conversion', expression: '1 km/h = 5/18 m/s | 1 m/s = 18/5 km/h' },
      { label: 'Avg Speed (Equal Dist)', expression: '(2 × S1 × S2) / (S1 + S2)' },
      { label: 'Boats & Streams', expression: 'Downstream = B + S | Upstream = B - S' },
    ],
    examples: [
      {
        problem: 'A train 150 m long passes a pole in 10 seconds. Find its speed in km/h.',
        solution: 'Speed = 150 / 10 = 15 m/s. In km/h = 15 × (18 / 5) = 3 × 18 = 54 km/h.',
        shortcut: '15 m/s × 3.6 = 54 km/h.',
        answer: '54 km/h',
      },
      {
        problem: 'A car travels from A to B at 40 km/h and returns at 60 km/h. Find average speed.',
        solution: 'Average speed = (2 × 40 × 60) / (40 + 60) = 4800 / 100 = 48 km/h.',
        shortcut: 'Harmonic mean of 40 and 60 = 48 km/h.',
        answer: '48 km/h',
      },
    ],
  },
  {
    id: 'ratio-proportion',
    title: 'Ratio and Proportion',
    shortTitle: 'Ratio & Proportion',
    summary: 'Combine multi-part ratios, divide amounts proportionally, and solve partnership shares.',
    placementWeight: 'High',
    concepts: [
      'A ratio a:b compares two quantities in the same unit.',
      'Multiplying or dividing both terms of a ratio by the same non-zero number keeps it unchanged.',
      'To combine A:B and B:C, make the common term B equal using LCM.',
      'In partnerships, profit is shared in the ratio of (Investment × Time).',
    ],
    formulas: [
      { label: 'Proportion Rule', expression: 'If a:b :: c:d, then a × d = b × c' },
      { label: 'Mean Proportional', expression: '√(a × b)' },
      { label: 'Third Proportional', expression: 'b^2 / a' },
      { label: 'Partnership Share', expression: 'Profit Ratio = (C1 × T1) : (C2 × T2)' },
    ],
    examples: [
      {
        problem: 'If A:B = 2:3 and B:C = 4:5, find A:B:C.',
        solution: 'Make B equal (LCM of 3 and 4 is 12). A:B = 8:12 and B:C = 12:15. Thus A:B:C = 8:12:15.',
        shortcut: 'N-method: (2×4) : (3×4) : (3×5) = 8 : 12 : 15.',
        answer: '8:12:15',
      },
      {
        problem: 'Divide ₹1,400 between Ram and Shyam in the ratio 3:4.',
        solution: 'Total parts = 3 + 4 = 7. One part = 1400 / 7 = ₹200. Ram = ₹600, Shyam = ₹800.',
        shortcut: '1400/7 = 200 per part -> 600 and 800.',
        answer: '₹600 and ₹800',
      },
    ],
  },
  {
    id: 'average',
    title: 'Average',
    shortTitle: 'Average',
    summary: 'Compute weighted averages, replacement effects, and consecutive number means instantly.',
    placementWeight: 'Medium',
    concepts: [
      'Average represents the central value: Sum of items divided by Count of items.',
      'Sum = Average × Number of items. Tracking changes in total sum solves most problems.',
      'The average of consecutive numbers (arithmetic progression) is simply the middle number or (First + Last)/2.',
    ],
    formulas: [
      { label: 'Basic Average', expression: 'Average = Sum of Observations / Number of Observations' },
      { label: 'Weighted Average', expression: '(n1×A1 + n2×A2) / (n1 + n2)' },
      { label: 'AP / Consecutive Avg', expression: '(First Term + Last Term) / 2' },
    ],
    examples: [
      {
        problem: 'The average of 5 numbers is 24. If one number is excluded, the average becomes 22. Find the excluded number.',
        solution: 'Sum of 5 numbers = 5 × 24 = 120. Sum of 4 numbers = 4 × 22 = 88. Excluded = 120 - 88 = 32.',
        shortcut: 'Excluded value = Old Avg + (Remaining Count × Decrease) = 24 + (4 × 2) = 32.',
        answer: '32',
      },
      {
        problem: 'Find the average of first 15 positive multiples of 4.',
        solution: 'First = 4, Last = 60. Average = (4 + 60) / 2 = 32.',
        shortcut: 'Middle term is the 8th multiple = 8 × 4 = 32.',
        answer: '32',
      },
    ],
  },
  {
    id: 'number-system',
    title: 'Number System',
    shortTitle: 'Number System',
    summary: 'Tackle divisibility rules, HCF & LCM, remainders, unit digits, and prime factors.',
    placementWeight: 'High',
    concepts: [
      'Divisibility by 3 or 9: Sum of digits is divisible by 3 or 9.',
      'Divisibility by 11: Difference between sum of odd-place and even-place digits is 0 or multiple of 11.',
      'For any two numbers a and b, Product(a, b) = HCF(a, b) × LCM(a, b).',
      'Unit digits of powers repeat every 4 cycles (cyclicity of 4).',
    ],
    formulas: [
      { label: 'HCF & LCM Identity', expression: 'a × b = HCF(a, b) × LCM(a, b)' },
      { label: 'Division Algorithm', expression: 'Dividend = (Divisor × Quotient) + Remainder' },
      { label: 'Sum of first n naturals', expression: 'n × (n + 1) / 2' },
    ],
    examples: [
      {
        problem: 'The HCF and LCM of two numbers are 12 and 144. If one number is 36, find the other.',
        solution: 'Other number = (HCF × LCM) / First number = (12 × 144) / 36 = 144 / 3 = 48.',
        shortcut: '36 / 12 = 3, so 144 / 3 = 48.',
        answer: '48',
      },
      {
        problem: 'Find the unit digit of 7^23.',
        solution: 'Unit digits of 7^n cycle every 4: 7, 9, 3, 1. Remainder of 23 ÷ 4 is 3. Third in cycle is 3.',
        shortcut: '23 mod 4 = 3 => 7^3 = 343 => unit digit is 3.',
        answer: '3',
      },
    ],
  },
  {
    id: 'mixtures-allegations',
    title: 'Mixtures and Allegations',
    shortTitle: 'Mixtures',
    summary: 'Apply the alligation cross rule to blend two concentrations, prices, or averages rapidly.',
    placementWeight: 'Medium',
    concepts: [
      'Alligation gives the ratio in which two ingredients at different prices or concentrations are mixed to get a target mean.',
      'The mean value MUST always lie strictly between the cheaper (lower) and dearer (higher) values.',
      'When replacing part of a pure liquid repeatedly with water, use the repeated dilution formula.',
    ],
    formulas: [
      { label: 'Alligation Cross Rule', expression: 'Qty(Cheaper) / Qty(Dearer) = (Dearer - Mean) / (Mean - Cheaper)' },
      { label: 'Repeated Replacement', expression: 'Final Qty = Initial × (1 - Removed / Total)^n' },
    ],
    examples: [
      {
        problem: 'In what ratio must rice at ₹40/kg be mixed with rice at ₹55/kg so the mixture costs ₹45/kg?',
        solution: 'Cheaper = 40, Dearer = 55, Mean = 45. Ratio = (55 - 45) : (45 - 40) = 10 : 5 = 2 : 1.',
        shortcut: 'Cross-subtract around 45: (55-45) : (45-40) = 2 : 1.',
        answer: '2:1',
      },
      {
        problem: 'A 40L vessel has pure milk. 4L is removed and replaced with water twice. Find remaining milk.',
        solution: 'Milk left = 40 × (1 - 4/40)^2 = 40 × (0.9)^2 = 40 × 0.81 = 32.4 litres.',
        shortcut: '10% removed twice => 100% -> 90% -> 81%. 81% of 40 = 32.4L.',
        answer: '32.4 litres',
      },
    ],
  },
];

export const TOPIC_MAP = Object.fromEntries(
  APTITUDE_TOPICS.map((t) => [t.id, t])
) as Record<AptitudeTopic['id'], AptitudeTopic>;
