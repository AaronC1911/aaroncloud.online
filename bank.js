const units = [
  'Polynomials',
  'Rational expressions',
  'Functions & models',
  'Exponentials & logarithms',
  'Trigonometry',
  'Plane geometry',
  'Circles',
  'Solids & design',
  'Statistics',
]
function bank(n, m) {
  const list = []
  let unit = 0
  function q(skill, note, prompt, answer, hint, why, choices = null, svg = '') {
    list.push({ unit, skill, note, prompt, answer, hint, why, choices, svg, id: list.length })
  }
  const a = n + m,
    b = n * m,
    k = (n % 4) + 2,
    r = (n % 3) + 2
  q(
    'Complex roots',
    'A degree d polynomial has d complex roots counting multiplicity. With real coefficients, nonreal roots come in conjugate pairs.',
    `A real polynomial of degree ${2 * n + 3} has 3 real roots counting multiplicity. How many conjugate pairs remain?`,
    n,
    'Count the nonreal roots first.',
    `${2 * n + 3} − 3 = ${2 * n} nonreal roots. Each pair uses two, giving ${n} pairs.`,
  )
  q(
    'Factoring',
    'To factor x² − sx + p, find two numbers with sum s and product p.',
    `Which expression factors x² − ${a}x + ${b}?`,
    `(x − ${n})(x − ${m})`,
    'Both signs must be negative.',
    `The middle terms add to −${a}x and the constants multiply to ${b}.`,
    [`(x + ${n})(x + ${m})`, `(x − ${n})(x + ${m})`, `(x − ${a})(x − ${b})`],
  )
  q(
    'Remainder theorem',
    'The remainder after division by x − c is P(c). A zero remainder makes x − c a factor.',
    `Divide x³ − ${n}x + ${m} by x − ${r}. What is the remainder?`,
    r ** 3 - n * r + m,
    'Substitute the zero of the divisor.',
    `P(${r}) = ${r ** 3} − ${n * r} + ${m} = ${r ** 3 - n * r + m}.`,
  )
  q(
    'Polynomial division',
    'Match leading terms, multiply back and subtract. The remainder must have lower degree than the divisor.',
    `For x ≠ ${n}, write (x² + ${m}x + 1)/(x − ${n}) as x + c + R/(x − ${n}). Find c.`,
    a,
    'Expand (x − n)(x + c).',
    `The x coefficient is c − ${n} = ${m}, so c = ${a}. The remaining constant is ${1 + n * a}.`,
  )
  q(
    'Multiplicity',
    'Even multiplicity touches the axis without crossing. Odd multiplicity crosses it.',
    `How does (x − ${n})^${m} (x + ${r}) behave at x = ${n}?`,
    m % 2 ? 'Crosses' : 'Touches and turns',
    'Read the exponent of the vanishing factor.',
    `The factor x − ${n} occurs ${m} times, an ${m % 2 ? 'odd' : 'even'} multiplicity.`,
    [m % 2 ? 'Touches and turns' : 'Crosses', 'Vertical asymptote', 'Hole'],
  )
  q(
    'End behavior',
    'The leading term controls the tails. Even degree gives matching tails. Negative leading coefficients send the right tail down.',
    `What are the left and right tails of −${n}x^${m} + x − 1?`,
    m % 2 ? 'Up, down' : 'Down, down',
    'Check degree parity and leading sign.',
    `The right falls because −${n} is negative. Degree ${m} makes the left tail ${m % 2 ? 'rise' : 'fall'}.`,
    [m % 2 ? 'Down, down' : 'Up, down', 'Up, up', 'Down, up'],
  )
  q(
    'Build from zeros',
    'Multiply linear factors for known zeros, then determine the scale using another point.',
    `A quadratic has zeros ${n} and −${m} and y-intercept −${b * r}. Find its leading coefficient.`,
    r,
    'Write A(x − n)(x + m), then set x = 0.',
    `At zero, −${b}A = −${b * r}, so A = ${r}.`,
  )
  q(
    'Difference of squares',
    'A² − B² = (A − B)(A + B). Look for a squared expression inside another expression.',
    `Find the positive real zero of x⁴ − ${n ** 4}.`,
    n,
    'Factor as a difference of two squares.',
    `(x² − ${n * n})(x² + ${n * n}) = 0. Only the first factor has real zeros, ±${n}.`,
  )
  unit++
  q(
    'Holes and restrictions',
    'Cancel factors, never terms. Excluded inputs stay excluded. A cancelled denominator factor may leave a hole.',
    `At what y-value is the hole in (x² − ${n * n})/(x − ${n})?`,
    2 * n,
    'Simplify before substituting.',
    `The graph follows y = x + ${n} except at x = ${n}, where y would be ${2 * n}.`,
  )
  q(
    'Asymptotes',
    'A remaining denominator zero gives a vertical asymptote. For equal degrees the horizontal asymptote is the ratio of leading coefficients.',
    `Find the horizontal asymptote y-value of (${n}x + 1)/(${m}x − 3).`,
    n / m,
    'Divide top and bottom by x.',
    `As |x| grows, 1/x and 3/x approach zero. The ratio approaches ${n}/${m}.`,
  )
  q(
    'Common denominators',
    'Use the least common denominator and distribute any minus sign to the whole numerator.',
    `Write ${n}/x − ${m}/(x + 1) over x(x + 1). What is the coefficient of x in the numerator?`,
    n - m,
    'Multiply each numerator by its missing factor.',
    `${n}(x + 1) − ${m}x = ${n - m}x + ${n}. Exclude 0 and −1.`,
  )
  q(
    'Products and quotients',
    'Divide by multiplying by the reciprocal. Exclude zeros of denominators and of the divisor.',
    `For x ≠ 0, −1, simplify [${n}x/(x + 1)] ÷ [${m}x/(x + 1)]. Enter the constant.`,
    n / m,
    'Flip the second fraction.',
    `Both x and x + 1 cancel after multiplying, leaving ${n}/${m}.`,
  )
  q(
    'Extraneous solutions',
    'Clearing denominators is reversible only on the original domain. Check every candidate.',
    `Solve (x² − ${n * n})/(x − ${n}) = ${2 * n}.`,
    'No solution',
    'What input is forbidden?',
    `Cancellation gives x + ${n} = ${2 * n}. The only candidate, ${n}, is excluded.`,
    [`x = ${n}`, `x = −${n}`, 'All real numbers'],
  )
  q(
    'Combined work',
    'When two workers share a task, add their rates in jobs per hour.',
    `Two pumps fill a tank separately in ${n} and ${m} hours. How many hours together?`,
    b / a,
    'Add 1/time for each pump, then invert.',
    `The rate is 1/${n} + 1/${m} = ${a}/${b}. Divide one tank by that rate for ${b}/${a} hours.`,
  )
  unit++
  q(
    'Piecewise rules',
    'Choose the interval containing the input. A filled endpoint is included, an open endpoint is excluded.',
    `Parking costs $4 through hour ${n}, then $3 per extra hour. Find C(${a}) in dollars.`,
    4 + 3 * m,
    'Only the hours after the cutoff cost extra.',
    `There are ${a} − ${n} = ${m} extra hours. Pay 4 + 3(${m}) = ${4 + 3 * m}.`,
  )
  q(
    'Transformations',
    'In A f(B(x − h)) + k, shift right h and up k. Vertical scale is |A| and horizontal scale is 1/|B|. A negative A reflects vertically.',
    `The point (2, ${m}) is on f. What is the y-coordinate at x = ${n + 2} on y = −3f(x − ${n}) + 4?`,
    4 - 3 * m,
    'Find the input inside f.',
    `The inside is 2, so the output is −3(${m}) + 4 = ${4 - 3 * m}.`,
  )
  q(
    'Absolute value',
    'An absolute value equation splits into positive and negative cases. Its graph has a corner at the vertex.',
    `What is the smaller solution to |x − ${n}| = ${m}?`,
    n - m,
    'Set the inside equal to the negative distance.',
    `The solutions are ${n} ± ${m}. The smaller is ${n - m}.`,
  )
  q(
    'Domain and range',
    'A square root needs a nonnegative radicand. Its unshifted outputs are nonnegative.',
    `Find the maximum value of ${n} − √(x − ${m}).`,
    n,
    'Make the square root as small as possible.',
    `The domain starts at ${m}. There the radical is zero, so the range is y ≤ ${n}.`,
  )
  q(
    'One-to-one functions',
    'An inverse is a function if every horizontal line meets the graph at most once. Swap inputs and outputs to invert a table.',
    `Which domain makes (x − ${n})² one-to-one and keeps the right half?`,
    `x ≥ ${n}`,
    'Locate the vertex.',
    `The graph increases to the right of ${n}. On this branch its inverse is ${n} + √x.`,
    [`x ≤ ${n}`, 'All real numbers', `x ≥ ${n - 1}`],
  )
  q(
    'Inverse operations',
    'Reverse the order of operations. The domain and range swap.',
    `For f(x) = ${n}x + ${m}, evaluate f⁻¹(${b + m}).`,
    m,
    'Solve for the original input.',
    `Subtract ${m} to get ${b}, then divide by ${n} to get ${m}.`,
  )
  q(
    'Composition',
    'In f(g(x)), evaluate g first. Its output must be in the domain of f.',
    `If f(x) = x² and g(x) = x + ${m}, find f(g(${n})).`,
    a * a,
    'Work from the inside out.',
    `g(${n}) = ${a}. Squaring gives ${a * a}.`,
  )
  q(
    'Constraints and inequalities',
    'Interpret inequalities in context. Round down for a maximum number of whole items.',
    `A trip costs $ ${m} plus $${n} per rider. With $${m + b + 1}, how many whole riders can go?`,
    m,
    'Subtract the fixed fee first.',
    `${n}x ≤ ${b + 1}. Dividing gives ${m} plus a fraction. Only ${m} fit.`,
  )
  q(
    'Combining models',
    'Profit equals revenue minus costs. If price depends on sales, multiply price by quantity first.',
    `Selling x items earns x(${a + 5} − x) dollars and costs ${m} + 2x. Find profit at x = ${n}.`,
    n * (m + 3) - m,
    'Compute both functions at the same input.',
    `Revenue is ${n * (m + 5)} and cost is ${m + 2 * n}. Subtract to get ${n * (m + 3) - m}.`,
  )
  q(
    'Intersections',
    'At an intersection both formulas give the same output. A sign change of the continuous difference brackets a root.',
    `Solve x² = ${n * n + n} for positive x to the nearest hundredth.`,
    Math.sqrt(n * n + n),
    'Compare squares at consecutive integers.',
    `The graphs intersect between ${n} and ${n + 1}. The positive square root is ${Math.sqrt(n * n + n).toFixed(2)} to two decimals.`,
  )
  q(
    'Average rate of change',
    'Use (final output − initial output)/(final input − initial input). This is a secant slope.',
    `For f(x) = x², find the average rate of change from ${n} to ${a}.`,
    n + a,
    'Use the change in output over the interval length.',
    `(${a * a} − ${n * n}) / ${m} = ${a + n}.`,
  )
  unit++
  q(
    'Growth and decay',
    'In A(1 ± r)^t, A is the initial amount and r is a decimal rate per period.',
    `A $${n * 100} bike loses ${m}% per year. Value in dollars after 2 years?`,
    n * 100 * (1 - m / 100) ** 2,
    'Use the retained percent twice.',
    `Multiply ${100 * n} by (1 − ${m}/100)² to get ${(100 * n * (1 - m / 100) ** 2).toFixed(2)}.`,
  )
  q(
    'Equivalent rates',
    'A periodic factor raised to the number of periods gives the combined factor. Take a root to reverse this.',
    `A culture grows ${n}% per month. What is its two-month percent growth? Enter the percent number.`,
    2 * n + (n * n) / 100,
    'Compound before subtracting the original amount.',
    `100[(1 + ${n}/100)² − 1] = ${(2 * n + (n * n) / 100).toFixed(2)}%.`,
  )
  q(
    'Build an exponential',
    'For equal steps, a constant ratio signals exponential change. A constant difference signals linear change.',
    `An exponential has f(0) = ${m} and f(2) = ${m * r * r}. Find the positive unit growth factor.`,
    r,
    'Divide to get the two-step factor.',
    `The ratio is ${r * r}. Its positive square root is ${r}.`,
  )
  q(
    'Logarithms',
    'logᵦ(x) = y means bʸ = x. Inputs must be positive. Logs turn powers into multiplication.',
    `Solve ${m} · 2^(3x) = ${m * n}.`,
    Math.log2(n) / 3,
    'Divide by the coefficient and take logs.',
    `2^(3x) = ${n}, so 3x ln 2 = ln ${n}. Divide to obtain ${(Math.log2(n) / 3).toFixed(3)} approximately.`,
  )
  q(
    'Long-run comparisons',
    'Exponential growth with base above 1 eventually beats any fixed polynomial, regardless of starting size.',
    `Which eventually stays largest as x grows without bound, including the polynomial ${n}x³?`,
    `${r}^x`,
    'Compare repeated multiplication with fixed powers.',
    `The exponential multiplies by ${r} each step. Ratios of consecutive positive polynomial values approach 1.`,
    [`${n}x³`, `${m}x²`, `${b}x`],
  )
  q(
    'Log rules',
    'The log of a product is a sum. The log of a quotient is a difference.',
    `Find log₂(${2 ** r}) + log₂(${2 ** k}).`,
    r + k,
    'Write each input as a power of 2.',
    `The powers are ${r} and ${k}. Their sum is ${r + k}.`,
  )
  unit++
  const angle = (n * 5 + m) % 12,
    deg = angle * 30,
    theta = (deg * Math.PI) / 180
  const graph = (f) =>
    `<svg viewBox="0 0 320 148" role="img" aria-label="Graph on a one-unit grid"><defs><pattern id="grid" width="16" height="16" x="0" y="10" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#37445e"/></pattern></defs><rect width="320" height="148" fill="url(#grid)"/><path d="M0 74H320M160 0V148" stroke="#bcc9dc"/><path d="M${Array.from({ length: 321 }, (_, i) => i + ',' + (74 - 16 * f((i - 160) / 16))).join(' ')}" fill="none" stroke="#6febff" stroke-width="3"/></svg>`
  q(
    'Radians',
    'One full turn is 360° or 2π radians. A radian subtends an arc equal to the radius.',
    `Convert ${n * 15}° to radians.`,
    (n * Math.PI) / 12,
    'Multiply by π/180.',
    `${n * 15}π/180 simplifies to ${n}π/12 radians.`,
  )
  for (const cos of [true, false]) {
    const f = cos ? 'cos' : 'sin',
      val = cos ? Math.cos(theta) : Math.sin(theta)
    q(
      cos ? 'Unit circle · cosine' : 'Unit circle · sine',
      'The unit circle point is (cos θ, sin θ). At 0°, 30°, 45°, 60°, 90°, sine is 0, 1/2, √2/2, √3/2, 1. Cosine reverses this list.',
      `Find ${f}(${deg}°).`,
      Math.abs(val) < 1e-8 ? 0 : val,
      `Read the ${cos ? 'horizontal' : 'vertical'} coordinate.`,
      `Rotate ${deg}° counterclockwise. The point is approximately (${Math.cos(theta).toFixed(3)}, ${Math.sin(theta).toFixed(3)}). Take its ${cos ? 'x' : 'y'} coordinate.`,
      null,
      `<svg viewBox="0 0 300 150"><circle cx="150" cy="75" r="62" stroke="#7084af" fill="none"/><path d="M65 75H235M150 0V150" stroke="#7084af"/><path d="M150 75L${150 + 62 * Math.cos(theta)} ${75 - 62 * Math.sin(theta)}" stroke="#79efff" stroke-width="3"/></svg>`,
    )
  }
  q(
    'Period from a graph',
    'For A sin(B(x − h)) + D, period = 2π/|B|. Measure the horizontal distance between consecutive peaks.',
    `Each square is 1 unit. What is the period of this cosine wave?`,
    k + 2,
    'Count from one peak to the next.',
    `One peak is at x = 0 and the next at x = ${k + 2}. The wave repeats every ${k + 2} units.`,
    null,
    graph((x) => 3 * Math.cos((2 * Math.PI * x) / (k + 2))),
  )
  q(
    'Periodic models',
    'Amplitude is half the total vertical change. The midline is the average of the extremes. Starting at the top suggests positive cosine.',
    `A wheel reaches ${2 * n + m} m at the top and ${m} m at the bottom. Find its amplitude in meters.`,
    n,
    'Find the radius, not the diameter.',
    `The diameter is ${2 * n}. Divide by 2 for ${n}. The midline is ${a} m.`,
  )
  q(
    'Frequency',
    'A full cycle takes T units, so the angular frequency is 2π/T.',
    `A tide repeats every ${n} hours. Find B > 0 for height = 3 sin(Bt) + ${m}, using radians.`,
    (2 * Math.PI) / n,
    'The argument advances 2π per cycle.',
    `B · ${n} = 2π. Divide by ${n} for 2π/${n}.`,
  )
  unit++
  q(
    'Triangle centers',
    'Medians meet at the centroid. Angle bisectors meet at the incenter, equidistant from sides. Perpendicular bisectors meet at the circumcenter, equidistant from vertices.',
    `A median is ${3 * n} cm. How far from the vertex is the centroid in cm?`,
    2 * n,
    'The centroid divides each median in a 2 to 1 ratio.',
    `The longer part is two thirds of ${3 * n}, or ${2 * n}.`,
  )
  q(
    'Choosing a center',
    'A circumscribed circle passes through the vertices. An inscribed circle touches each side.',
    `A triangular lot has sides ${3 * n}, ${4 * n}, ${5 * n}. Which center is equally far from the ${m % 2 ? 'three sides' : 'three corners'}?`,
    m % 2 ? 'Incenter' : 'Circumcenter',
    'Decide whether distances are measured to lines or points.',
    m % 2
      ? 'Angle bisectors equalize perpendicular distances to adjacent sides.'
      : 'Every point on a perpendicular bisector is equally distant from the two endpoints.',
    [m % 2 ? 'Circumcenter' : 'Incenter', 'Centroid', 'Orthocenter'],
  )
  q(
    'Parallelograms',
    'Draw a diagonal. Parallel sides give two pairs of alternate interior angles. The shared diagonal gives ASA congruence, proving opposite sides equal. Diagonals bisect each other.',
    `The halves of one diagonal measure 2x + ${m} and ${2 * n + m}. Find x.`,
    n,
    'Set the halves equal.',
    `2x + ${m} = ${2 * n + m}. Subtract ${m} and halve the result.`,
  )
  q(
    'Polygon angles',
    'Triangulating a convex n-gon from one vertex gives n − 2 triangles. Exterior angles sum to 360°.',
    `Find one interior angle of a regular ${n + 3}-gon in degrees.`,
    180 - 360 / (n + 3),
    'Subtract one exterior angle from 180°.',
    `Each exterior angle is 360/${n + 3} degrees. Subtracting gives ${(180 - 360 / (n + 3)).toFixed(2)}° approximately.`,
  )
  q(
    'Similarity and proof',
    'Two matching angles prove triangle similarity. A segment parallel to a side creates equal corresponding angles.',
    `A segment parallel to the base of a triangle cuts off a smaller triangle with side ratio ${n} to ${a} (small to large). The large base is ${a * r}. Find the smaller base.`,
    n * r,
    'Use the ratio of corresponding sides.',
    `By AA similarity, the smaller base is ${a * r} × ${n}/${a} = ${n * r}.`,
  )
  unit++
  q(
    'Central and inscribed angles',
    'A central angle equals its intercepted arc in degrees. An inscribed angle is half its intercepted arc.',
    `An inscribed angle intercepts a ${n * 10}° arc. Find the angle in degrees.`,
    n * 5,
    'Its vertex is on the circle.',
    `Half the intercepted arc is ${n * 10}/2 = ${n * 5}°.`,
  )
  q(
    'Tangent angles',
    'A radius is perpendicular to a tangent at contact. Two tangents from one external point have equal lengths.',
    `Two tangents intercept a minor arc of ${n * 9}°. Find the angle between them in degrees.`,
    180 - n * 9,
    'Draw radii to both contact points.',
    `Two right angles leave 180° for the central and exterior angles. Subtract ${n * 9}° to get ${180 - n * 9}°.`,
  )
  q(
    'Chord products',
    'For intersecting chords multiply the two pieces of each chord. For secants from outside use external length times whole length.',
    `Two chords intersect. One has pieces ${n} and ${m}. The other has one piece ${r}. Find the missing piece.`,
    b / r,
    'Set the two products equal.',
    `${r}x = ${n} × ${m} = ${b}. Divide by ${r}.`,
  )
  q(
    'Tangent and secant',
    'A tangent length squared equals the product of the outside and total lengths of a secant from the same point.',
    `A secant has external length ${n} and total length ${n * r * r}. Find the tangent length.`,
    n * r,
    'Take the positive square root of the product.',
    `The tangent squared is ${n * n * r * r}. Its positive root is ${n * r}.`,
  )
  q(
    'Arc length',
    'Similar sectors with equal angles scale arc and radius together. Thus θ = s/r in radians.',
    `Radius ${n}, central angle π/${r} radians. Find the arc length.`,
    (n * Math.PI) / r,
    'Multiply radius by radians.',
    `s = rθ = ${n}π/${r}.`,
  )
  q(
    'Sector area',
    'The sector takes the same fraction of πr² as its angle takes of a full turn.',
    `Find the area of a ${30 * r}° sector of radius ${n}.`,
    (Math.PI * n * n * r) / 12,
    'Use angle divided by 360.',
    `(${30 * r}/360) × π × ${n * n} = ${n * n * r}π/12.`,
  )
  q(
    'Circle equations',
    '(x − h)² + (y − k)² = r² has center (h,k). Complete each square by adding the square of half the linear coefficient.',
    `Find the radius of x² + y² − ${2 * n}x + ${2 * m}y = ${r * r - n * n - m * m}.`,
    r,
    'Move to center-radius form.',
    `Add ${n * n} and ${m * m} to both sides. (x − ${n})² + (y + ${m})² = ${r * r}, so r = ${r}.`,
  )
  unit++
  const solids = ['Prism', 'Cylinder', 'Pyramid', 'Cone', 'Sphere']
  for (let i = 0; i < 5; i++) {
    const base = i % 2 ? Math.PI * n * n : b
    q(
      solids[i] + ' volume',
      'Prisms and cylinders use Bh. Pyramids and cones use Bh/3. A sphere uses 4πr³/3. B is base area and h is perpendicular height.',
      `Find the volume of a ${solids[i].toLowerCase()} with ${i % 2 || i === 4 ? 'radius ' + n : 'rectangular base ' + n + ' by ' + m}${i === 4 ? '' : ' and height ' + a}.`,
      i === 4 ? (4 * Math.PI * n ** 3) / 3 : (base * a) / (i >= 2 ? 3 : 1),
      i === 4 ? 'Cube the radius.' : 'Find base area first.',
      i === 4
        ? `V = 4π(${n})³/3 = ${4 * n ** 3}π/3.`
        : `B = ${i % 2 ? n * n + 'π' : b}. Multiply by ${a}${i >= 2 ? ' and divide by 3' : ''}.`,
    )
  }
  q(
    'Cross sections',
    'A slice parallel to the base of a prism is congruent to it. A parallel slice of a pyramid is similar to the base.',
    `A square pyramid has base side ${n * r}. A parallel cut is 1/${r} of the height from its tip. Find the area of the slice.`,
    n * n,
    'Scale lengths first, then square.',
    `Similarity gives side ${n * r}/${r} = ${n}. The area is ${n * n}.`,
  )
  q(
    'Solids of revolution',
    'Rotate a rectangle around one side for a cylinder, a right triangle around a leg for a cone, or a semicircle around its diameter for a sphere.',
    `Rotate a ${n} by ${m} rectangle around its side of length ${n}. What forms?`,
    `Cylinder of radius ${m}`,
    'The axis becomes the height.',
    `Each perpendicular segment sweeps a disk of radius ${m}, constant over height ${n}.`,
    [`Cone of radius ${m}`, `Sphere of radius ${n}`, `Cylinder of radius ${a}`],
  )
  q(
    'Density',
    'Divide a total by area or volume to find density. Keep squared and cubed units consistent.',
    `A sample of volume ${n} cm³ weighs ${b} grams. Find grams per cm³.`,
    m,
    'Use mass per unit volume.',
    `${b} g / ${n} cm³ = ${m} g/cm³.`,
  )
  q(
    'Optimization',
    'Use the constraint to eliminate a variable. A downward-opening quadratic reaches its maximum at x = −b/(2a).',
    `With ${4 * n} meters of fencing, what is the maximum rectangular area in square meters?`,
    n * n,
    'Write the other side as half the perimeter minus x.',
    `A = x(${2 * n} − x) = ${n * n} − (x − ${n})². The square term vanishes at x = ${n}.`,
  )
  unit++
  q(
    'Sampling and populations',
    'Random sampling supports generalization to the population sampled. A large voluntary sample can still be biased.',
    `A school randomly selects ${n * 10} students from the entire junior roster. Which population does this best represent?`,
    'All juniors at that school',
    'Inspect who could be selected.',
    'Every junior there had a chance to be sampled. Other grades and schools were outside the sampling frame.',
    ['All high schoolers', 'All grades at that school', 'All juniors in the state'],
  )
  q(
    'Study design',
    'Experiments assign treatments. Observational studies record existing differences. Surveys ask questions. Random assignment supports causal conclusions.',
    `Researchers randomly assign ${n * 20} volunteers to two study methods and compare scores. What is the design?`,
    'Randomized experiment',
    'Who chose the method?',
    'Researchers assigned the treatments at random, helping balance confounding variables. Volunteers may not represent everyone.',
    ['Observational study', 'Sample survey', 'Population census'],
  )
  q(
    'Evaluating claims',
    'Association alone cannot establish causation. Check for confounders, selection bias and missing comparison groups.',
    `Among ${n * 100} runners, people who chose a fitness app ran farther. What follows?`,
    'An association in this sample',
    'Was app use assigned randomly?',
    'Already motivated runners may be more likely to download the app and to run farther.',
    ['The app caused longer runs', 'The app works for everyone', 'Motivation cannot matter'],
  )
  q(
    'Point estimates',
    'Estimate a population proportion with successes divided by sample size. Estimate a population mean with the sample average.',
    `In a random sample of ${a * 10} people, ${n * 10} prefer option A. Estimate the population proportion as a decimal.`,
    n / a,
    'Use the entire sample as denominator.',
    `${n * 10}/${a * 10} = ${n}/${a}. This estimates a proportion, not a guaranteed population value.`,
  )
  q(
    'Simulated margins of error',
    'Use repeated samples of the same size. Half the width of a symmetric central 95% interval estimates the margin of error.',
    `The middle 95% of simulated sample means span ${50 + m - n} to ${50 + m + n}. Estimate the margin of error.`,
    n,
    'Find the distance from the center to either end.',
    `Width = ${2 * n}. Half the width gives ±${n} around ${50 + m}.`,
  )
  q(
    'Randomization tests',
    'Shuffle group labels under the no-difference assumption. Count simulated differences at least as extreme as observed.',
    `In 1000 shuffles, ${n * m} differences are at least as extreme as observed. Estimate the two-sided tail proportion.`,
    b / 1000,
    'Use extreme outcomes divided by all simulations.',
    `${b}/1000 = ${b / 1000}. At a 0.05 cutoff this ${b < 50 ? 'provides' : 'does not provide strong'} evidence against no difference.`,
  )
  q(
    'Sample variability',
    'With independent random sampling, typical sampling error scales as 1/√N. Larger samples reduce random variation, not systematic bias.',
    `A poll has margin ${n} percentage points. With 4 times the sample size under similar conditions, estimate the new margin in points.`,
    n / 2,
    'Use the square root of the sample size ratio.',
    `√4 = 2, so divide ${n} by 2 to get ${n / 2}.`,
  )
  unit = 2
  q(
    'Reading a graph',
    'A turning point separates increasing and decreasing intervals. A parabola is symmetric about its vertex line.',
    `Each grid square is 1 unit. At what x does the graph change from decreasing to increasing?`,
    n - 9,
    'Find the lowest point and count horizontally from the vertical axis.',
    `The vertex is (${n - 9}, −2). The graph decreases to the left and increases to the right of x = ${n - 9}.`,
    null,
    graph((x) => 0.5 * (x - (n - 9)) ** 2 - 2),
  )
  q(
    'Comparing representations',
    'Compare two functions using the same feature and units. The y-intercept is the output at zero.',
    `A has table entries (−1, 3), (0, ${a}), (1, 5). B(x) = x² + ${m}. How much higher is A’s y-intercept than B’s?`,
    n,
    'Find the two outputs at zero.',
    `A(0) = ${a} and B(0) = ${m}. Their difference is ${n}.`,
  )
  q(
    'Systems of constraints',
    'Translate each limit separately. A feasible point satisfies every constraint at once.',
    `A box holds at most ${a} items and at most ${3 * n + 2 * m} kg. You pack ${m} two-kg items. How many three-kg items can you still add?`,
    n,
    'Let x be the remaining count. Test both space and mass.',
    `x + ${m} ≤ ${a} and 3x + ${2 * m} ≤ ${3 * n + 2 * m}. Both require x ≤ ${n}.`,
  )
  q(
    'Interpreting expressions',
    'Read a grouped expression as a single quantity and track its units through the formula.',
    `A venue charges C(t) = ${n} + ${m}|t − 4| dollars for t hours. What does |t − 4| measure?`,
    'Hours away from a four-hour booking',
    'Absolute value measures distance.',
    'The difference can be negative. Absolute value charges the same penalty for being early or late.',
    ['Total dollars', 'Hours beyond four only', 'The fixed fee'],
  )
  q(
    'Discontinuities',
    'Check the left and right values at a boundary. A jump occurs if the one-sided limits differ.',
    `A fee is ${n}x for x below 2 and ${n}x + ${m} for x ≥ 2. How large is the jump at 2?`,
    m,
    'Compare the two formulas at the boundary.',
    `The left limit is ${2 * n} and the right limit is ${2 * n + m}. The difference is ${m}.`,
  )
  q(
    'Equation from a graph',
    'In a shifted absolute value function the vertex gives the shifts. Use a second point to find slope magnitude.',
    `Each grid square is 1 unit. Which equation fits the graph?`,
    `y = |x − ${r}| − ${k - 1}`,
    'Read the corner coordinates.',
    `The vertex is (${r}, −${k - 1}) and both arms rise one unit per horizontal unit away from it.`,
    [`y = |x + ${r}| − ${k - 1}`, `y = |x − ${r}| + ${k - 1}`, `y = −|x − ${r}| − ${k - 1}`],
    graph((x) => Math.abs(x - r) - k + 1),
  )
  unit = 5
  q(
    'Rectangle proof',
    'A parallelogram with congruent diagonals is a rectangle. Compare the triangles formed by each diagonal and two adjacent sides using SSS.',
    `A parallelogram has two diagonals of length ${a}. What extra conclusion is guaranteed?`,
    'All four angles are right angles',
    'Compare adjacent angles using triangles with equal sides.',
    'SSS gives congruent adjacent angles. They also sum to 180°, so both are 90°. Opposite angles are equal.',
    ['All four sides are equal', 'The diagonals are perpendicular', 'It is a square'],
  )
  unit = 6
  q(
    'Intersecting arcs',
    'Inside the circle use half the sum of opposite arcs. Outside use half the difference between far and near arcs.',
    `Two secants meet outside a circle. Their intercepted arcs measure ${a * 5}° and ${m * 5}°. Find the exterior angle in degrees.`,
    n * 2.5,
    'Subtract the smaller arc first.',
    `The difference is ${5 * n}°. Half of that is ${2.5 * n}°.`,
  )
  unit = 8
  q(
    'Reading reports',
    'Check who collected the data, how the sample was selected and whether a chart distorts magnitudes. Bar lengths should start at zero.',
    `A report shows sales of ${a} and ${a + 2} with bars starting at ${a - 2}. The second bar is twice as tall. What is the actual increase in units?`,
    2,
    'Ignore the displayed lengths and read the values.',
    `${a + 2} − ${a} = 2 units. The truncated axis makes the increase look like a doubling.`,
  )
  unit = 4
  q(
    'Phase shifts',
    'For sin(B(x − h)), the rising midline crossing shifts right h. Factor out B before reading the shift.',
    `Find the smallest nonnegative right shift in y = sin(${n}x − π). Use radians.`,
    Math.PI / n,
    'Factor out the coefficient of x.',
    `The angle is ${n}(x − π/${n}). The shift is π/${n}, half the period.`,
  )
  unit = 0
  q(
    'Conjugate factors',
    'For real coefficients, (x − (a + bi))(x − (a − bi)) = (x − a)² + b².',
    `A monic quadratic with real coefficients has root ${n} + ${m}i. Find the constant term.`,
    n * n + m * m,
    'Multiply the conjugate pair. Remember i² = −1.',
    `The product (${n} + ${m}i)(${n} − ${m}i) is ${n * n} + ${m * m} = ${n * n + m * m}.`,
  )
  return list
}
