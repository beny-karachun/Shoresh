// nutrition.js
// Core nutrition data tables and math — a faithful port of the calculation
// logic from the original Streamlit app.py (count_sig_figs / round_to_sig_figs
// / calculate_with_sig_figs), plus the field mappings, nutrient categories and
// red-label thresholds.

// ---------------------------------------------------------------------------
// Field label mapping (DB column -> Hebrew label). Mirrors FIELDS_MAPPING.
// ---------------------------------------------------------------------------
export const FIELDS_MAPPING = {
  // Macronutrients
  food_energy: 'קלוריות (קק"ל)',
  protein: 'חלבון (גרם)',
  total_fat: 'שומן כולל (גרם)',
  carbohydrates: 'פחמימות (גרם)',
  total_dietary_fiber: 'סיבים תזונתיים (גרם)',
  total_sugars: 'סוכרים (גרם)',
  alcohol: 'אלכוהול (גרם)',
  moisture: 'לחות (גרם)',

  // Fats
  saturated_fat: 'שומן רווי (גרם)',
  mono_unsaturated_fat: 'שומן חד בלתי רווי (גרם)',
  poly_unsaturated_fat: 'שומן רב בלתי רווי (גרם)',
  trans_fatty_acids: 'שומן טרנס (גרם)',
  cholesterol: 'כולסטרול (מ"ג)',
  linoleic: 'חומצה לינולאית (אומגה 6) (גרם)',
  linolenic: 'חומצה לינולנית (אומגה 3) (גרם)',
  oleic: 'חומצה אולאית (גרם)',
  docosahexanoic: 'DHA (גרם)',
  eicosapentaenoic: 'EPA (גרם)',
  arachidonic: 'חומצה ארכידונית (גרם)',

  // Vitamins
  vitamin_a_iu: 'ויטמין A (יחב"ל)',
  vitamin_a_re: 'ויטמין A (מק"ג RE)',
  carotene: 'קרוטן (מק"ג)',
  vitamin_e: 'ויטמין E (מ"ג)',
  vitamin_c: 'ויטמין C (מ"ג)',
  thiamin: 'תיאמין B1 (מ"ג)',
  riboflavin: 'ריבופלאבין B2 (מ"ג)',
  niacin: 'ניאצין B3 (מ"ג)',
  vitamin_b6: 'ויטמין B6 (מ"ג)',
  folate: 'חומצה פולית (מק"ג)',
  vitamin_b12: 'ויטמין B12 (מק"ג)',
  vitamin_d: 'ויטמין D (מק"ג)',
  vitamin_k: 'ויטמין K (מק"ג)',
  pantothenic_acid: 'חומצה פנטותנית (מ"ג)',
  biotin: 'ביוטין (מק"ג)',
  choline: 'כולין (מ"ג)',

  // Minerals
  calcium: 'סידן (מ"ג)',
  iron: 'ברזל (מ"ג)',
  magnesium: 'מגנזיום (מ"ג)',
  phosphorus: 'זרחן (מ"ג)',
  potassium: 'אשלגן (מ"ג)',
  sodium: 'נתרן (מ"ג)',
  zinc: 'אבץ (מ"ג)',
  copper: 'נחושת (מ"ג)',
  manganese: 'מנגן (מ"ג)',
  selenium: 'סלניום (מק"ג)',
  iodine: 'יוד (מק"ג)',

  // Amino Acids
  isoleucine: 'איזולאוצין (גרם)',
  leucine: 'לאוצין (גרם)',
  valine: 'ואלין (גרם)',
  lysine: 'ליזין (גרם)',
  methionine: 'מתיונין (גרם)',
  phenylalanine: 'פנילאלנין (גרם)',
  threonine: 'תראונין (גרם)',
  tryptophan: 'טריפטופן (גרם)',
  histidine: 'היסטידין (גרם)',
  arginine: 'ארגינין (גרם)',

  // Other
  fructose: 'פרוקטוז (גרם)',
  sugar_alcohols: 'רב כהלים (גרם)',
};

// Mapping from product nutrition fields to retention factor columns.
// Mirrors RETENTION_FIELD_MAPPING.
export const RETENTION_FIELD_MAPPING = {
  vitamin_b12: 'vitamin_b12',
  folate: 'folate',
  vitamin_b6: 'vitamin_b6',
  niacin: 'niacin',
  riboflavin: 'riboflavin',
  thiamin: 'thiamin',
  vitamin_c: 'vitamin_c',
  carotene: 'carotene',
  vitamin_a_re: 'vitamin_a_re',
  vitamin_a_iu: 'vitamin_a_iu',
  copper: 'copper',
  zinc: 'zinc',
  sodium: 'sodium',
  potassium: 'potassium',
  phosphorus: 'phosphorus',
  magnesium: 'magnesium',
  iron: 'iron',
  calcium: 'calcium',
};

// Storage class of each `products` column (INTEGER | REAL | TEXT), taken from
// `PRAGMA table_info(products)`. Needed so the significant-figures logic can
// reproduce Python's behaviour: pandas reads REAL columns as floats, so e.g.
// the stored value 17 in `sodium` becomes the string "17.0" (3 sig figs),
// whereas the INTEGER column `food_energy` stays "70" (2 sig figs).
export const PRODUCT_COL_TYPES = {
  Code: 'INTEGER', smlmitzrach: 'INTEGER', shmmitzrach: 'TEXT', makor: 'REAL',
  edible: 'REAL', psolet: 'REAL', ahuz_ibud_nozlim: 'REAL', protein: 'REAL',
  total_fat: 'REAL', carbohydrates: 'REAL', food_energy: 'INTEGER', alcohol: 'REAL',
  moisture: 'REAL', total_dietary_fiber: 'REAL', calcium: 'REAL', iron: 'REAL',
  magnesium: 'REAL', phosphorus: 'REAL', potassium: 'REAL', sodium: 'REAL',
  zinc: 'REAL', copper: 'REAL', vitamin_a_iu: 'REAL', carotene: 'REAL',
  vitamin_e: 'REAL', vitamin_c: 'REAL', thiamin: 'REAL', riboflavin: 'REAL',
  niacin: 'REAL', vitamin_b6: 'REAL', folate: 'REAL', folate_dfe: 'REAL',
  vitamin_b12: 'REAL', cholesterol: 'REAL', saturated_fat: 'REAL', butyric: 'REAL',
  caproic: 'REAL', caprylic: 'REAL', capric: 'REAL', lauric: 'REAL', myristic: 'REAL',
  palmitic: 'REAL', stearic: 'REAL', oleic: 'REAL', linoleic: 'REAL', linolenic: 'REAL',
  arachidonic: 'REAL', docosahexanoic: 'REAL', palmitoleic: 'REAL', parinaric: 'REAL',
  gadoleic: 'REAL', eicosapentaenoic: 'REAL', erucic: 'REAL', docosapentaenoic: 'REAL',
  mono_unsaturated_fat: 'REAL', poly_unsaturated_fat: 'REAL', vitamin_d: 'REAL',
  total_sugars: 'REAL', trans_fatty_acids: 'REAL', vitamin_a_re: 'REAL',
  isoleucine: 'REAL', leucine: 'REAL', valine: 'REAL', lysine: 'REAL', threonine: 'REAL',
  methionine: 'REAL', phenylalanine: 'REAL', tryptophan: 'REAL', histidine: 'REAL',
  tyrosine: 'REAL', arginine: 'REAL', cystine: 'REAL', serine: 'REAL', vitamin_k: 'REAL',
  pantothenic_acid: 'REAL', iodine: 'REAL', selenium: 'REAL', sugar_alcohols: 'REAL',
  choline: 'REAL', biotin: 'REAL', manganese: 'REAL', fructose: 'REAL',
  tarich_ptiha: 'REAL', tarich_idkun: 'TEXT', english_name: 'TEXT',
};

// ---------------------------------------------------------------------------
// Significant-figures math — faithful port of the Python helpers.
// ---------------------------------------------------------------------------

// Reproduce Python's str() for a value coming out of the DB / float math.
// The only material difference between JS String() and Python str() for our
// data is integer-valued floats: Python str(17.0) === "17.0" while
// String(17.0) === "17". For REAL columns we therefore append ".0".
function reprForSigFigs(value, isReal) {
  if (
    isReal &&
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value)
  ) {
    return `${value}.0`;
  }
  return String(value);
}

// Port of count_sig_figs(value). `isReal` indicates the value originated from a
// REAL column (or is a computed float), so integer-valued numbers keep a
// trailing ".0" exactly as Python's float repr would.
export function countSigFigs(value, isReal = false) {
  if (value === null || value === undefined) return 0;

  let s = reprForSigFigs(value, isReal).toLowerCase();

  // Handle scientific notation
  if (s.includes('e')) {
    const base = s.split('e')[0];
    return countSigFigs(base, false);
  }

  // Remove negative sign
  s = s.replace(/-/g, '');

  // Remove decimal point
  const sNoDecimal = s.replace(/\./g, '');

  // Strip leading zeros
  const sStripped = sNoDecimal.replace(/^0+/, '');

  if (!sStripped) return 0;

  return sStripped.length;
}

// Port of round_to_sig_figs(x, sig_figs) — round x to `sigFigs` significant
// figures, matching CPython's round() (round-half-to-EVEN on the true double).
//
// We take 41 significant digits of the true IEEE-754 value via toExponential,
// then round that digit string with explicit half-to-even. This matches CPython
// for both genuine ties (70 * 1.5 = 105.0 -> 100, not 110) and binary near-ties
// (24.85 is really 24.850000000000001 -> 24.9), neither of which
// Number.toPrecision (half-away) nor naive `x * 10^n` scaling get right.
//
// Why 41 digits: a double sits at most ~0.5 ULP (~1e-16 relative) from a
// decimal rounding boundary, so a run of 9s/0s past the sig-fig position (which
// is <= 17) can extend at most ~17 digits. 41 leaves ample margin, so
// toExponential's own rounding at the 41st digit can never carry-cascade back
// to the boundary and fabricate (or erase) a tie.
export function roundToSigFigs(x, sigFigs) {
  if (x === 0) return 0;
  if (!Number.isFinite(x)) return x;
  const sf = Math.max(1, Math.min(100, sigFigs));

  const neg = x < 0;
  const [mantissa, expPart] = Math.abs(x).toExponential(40).split('e');
  const exp = parseInt(expPart, 10);
  const digits = mantissa.replace('.', ''); // 17 significant digit chars

  if (sf >= digits.length) return x; // already at/under available precision

  const keep = digits.slice(0, sf).split('').map(Number);
  const nextDigit = Number(digits[sf]);
  const restNonZero = /[1-9]/.test(digits.slice(sf + 1));

  let roundUp;
  if (nextDigit > 5) roundUp = true;
  else if (nextDigit < 5) roundUp = false;
  else if (restNonZero) roundUp = true;          // > half
  else roundUp = keep[sf - 1] % 2 === 1;          // exact half -> round to even

  // The decimal place value of the last kept digit (fixed even if a carry
  // prepends a new leading digit, e.g. 9.99 -> 10.0).
  const lastPlace = exp - (sf - 1);

  if (roundUp) {
    let i = sf - 1;
    while (i >= 0 && keep[i] === 9) { keep[i] = 0; i -= 1; }
    if (i < 0) keep.unshift(1);
    else keep[i] += 1;
  }

  const result = Number(`${keep.join('')}e${lastPlace}`);
  return neg ? -result : result;
}

// Port of calculate_with_sig_figs(original_value, factor). Returns the scaled
// value rounded to the significant figures present in the original value.
// `isReal` should be true when the original value came from a REAL column or a
// previous float computation (default true — matches every nutrition field
// except the INTEGER `food_energy`, which callers flag explicitly).
export function calculateWithSigFigs(originalValue, factor, isReal = true) {
  if (originalValue === null || originalValue === undefined) return 0;

  const valFloat = Number(originalValue);
  if (Number.isNaN(valFloat)) return 0;
  if (valFloat === 0) return 0;

  const sigFigs = countSigFigs(originalValue, isReal);
  if (sigFigs === 0) return 0;

  const newVal = valFloat * factor;
  return roundToSigFigs(newVal, sigFigs);
}

// Convenience wrapper that knows the products-table column types, so callers
// can pass a raw field name and get the correct sig-fig treatment.
export function calcField(field, rawValue, factor) {
  const isReal = PRODUCT_COL_TYPES[field] !== 'INTEGER';
  return calculateWithSigFigs(rawValue, factor, isReal);
}

// ---------------------------------------------------------------------------
// Display formatting
// ---------------------------------------------------------------------------

// Reproduce Python str() of a number that is the result of
// calculate_with_sig_figs (always a float, except an exact 0 which Python
// returns as int 0). Used so displayed values match the original app exactly,
// e.g. "2.0" rather than "2", and "5e-05" rather than "0.00005".
export function fmtCalc(value) {
  if (value === 0) return '0';
  if (typeof value !== 'number' || !Number.isFinite(value)) return String(value);
  return pyFloatRepr(value);
}

// Reproduce Python's str()/repr() of a float:
//  - scientific notation when the decimal exponent < -4 or >= 16
//    (Python pads the exponent to >= 2 digits, e.g. "5e-05", "1.5e-05")
//  - otherwise plain decimal, with a trailing ".0" for integer-valued floats
function pyFloatRepr(x) {
  const neg = x < 0;
  const ax = Math.abs(x);
  const expStr = ax.toExponential(); // shortest round-trip mantissa + exponent
  const exp = parseInt(expStr.split('e')[1], 10);
  let s;
  if (exp < -4 || exp >= 16) {
    // pad a single-digit exponent to two digits (V8 "5e-5" -> Python "5e-05")
    s = expStr.replace(/e([+-])(\d)$/, 'e$10$2');
  } else {
    s = Number.isInteger(ax) ? `${ax}.0` : String(ax);
  }
  return neg ? `-${s}` : s;
}

// ---------------------------------------------------------------------------
// Label designer support tables (ported verbatim from app.py).
// ---------------------------------------------------------------------------

// Full nutrient composition table, grouped by category: [field, label, unit].
export const NUTRIENT_CATEGORIES = {
  'מקרו-נוטריינטים': [
    ['food_energy', 'אנרגיה', 'קק"ל'],
    ['protein', 'חלבון', 'גרם'],
    ['total_fat', 'שומן כולל', 'גרם'],
    ['carbohydrates', 'פחמימות', 'גרם'],
    ['total_dietary_fiber', 'סיבים', 'גרם'],
    ['total_sugars', 'סוכרים', 'גרם'],
    ['alcohol', 'אלכוהול', 'גרם'],
    ['moisture', 'לחות', 'גרם'],
  ],
  'שומנים': [
    ['saturated_fat', 'שומן רווי', 'גרם'],
    ['mono_unsaturated_fat', 'חד בלתי רווי', 'גרם'],
    ['poly_unsaturated_fat', 'רב בלתי רווי', 'גרם'],
    ['trans_fatty_acids', 'טרנס', 'גרם'],
    ['cholesterol', 'כולסטרול', 'מ"ג'],
    ['linoleic', 'אומגה 6', 'גרם'],
    ['linolenic', 'אומגה 3', 'גרם'],
    ['oleic', 'אולאית', 'גרם'],
    ['docosahexanoic', 'DHA', 'גרם'],
    ['eicosapentaenoic', 'EPA', 'גרם'],
    ['arachidonic', 'ארכידונית', 'גרם'],
  ],
  'ויטמינים': [
    ['vitamin_a_iu', 'ויטמין A', 'יחב"ל'],
    ['vitamin_a_re', 'ויטמין A', 'מק"ג RE'],
    ['carotene', 'קרוטן', 'מק"ג'],
    ['vitamin_e', 'ויטמין E', 'מ"ג'],
    ['vitamin_c', 'ויטמין C', 'מ"ג'],
    ['thiamin', 'B1', 'מ"ג'],
    ['riboflavin', 'B2', 'מ"ג'],
    ['niacin', 'B3', 'מ"ג'],
    ['vitamin_b6', 'B6', 'מ"ג'],
    ['folate', 'פולית', 'מק"ג'],
    ['vitamin_b12', 'B12', 'מק"ג'],
    ['vitamin_d', 'ויטמין D', 'מק"ג'],
    ['vitamin_k', 'ויטמין K', 'מק"ג'],
    ['pantothenic_acid', 'פנטותנית', 'מ"ג'],
    ['biotin', 'ביוטין', 'מק"ג'],
    ['choline', 'כולין', 'מ"ג'],
  ],
  'מינרלים': [
    ['calcium', 'סידן', 'מ"ג'],
    ['iron', 'ברזל', 'מ"ג'],
    ['magnesium', 'מגנזיום', 'מ"ג'],
    ['phosphorus', 'זרחן', 'מ"ג'],
    ['potassium', 'אשלגן', 'מ"ג'],
    ['sodium', 'נתרן', 'מ"ג'],
    ['zinc', 'אבץ', 'מ"ג'],
    ['copper', 'נחושת', 'מ"ג'],
    ['manganese', 'מנגן', 'מ"ג'],
    ['selenium', 'סלניום', 'מק"ג'],
    ['iodine', 'יוד', 'מק"ג'],
  ],
  'חומצות אמינו': [
    ['isoleucine', 'איזולאוצין', 'גרם'],
    ['leucine', 'לאוצין', 'גרם'],
    ['valine', 'ואלין', 'גרם'],
    ['lysine', 'ליזין', 'גרם'],
    ['methionine', 'מתיונין', 'גרם'],
    ['phenylalanine', 'פנילאלנין', 'גרם'],
    ['threonine', 'תראונין', 'גרם'],
    ['tryptophan', 'טריפטופן', 'גרם'],
    ['histidine', 'היסטידין', 'גרם'],
    ['arginine', 'ארגינין', 'גרם'],
  ],
  'אחרים': [
    ['fructose', 'פרוקטוז', 'גרם'],
    ['sugar_alcohols', 'רב כהלים', 'גרם'],
  ],
};

// Mandatory fields shown (and editable) on the nutrition label.
export const MANDATORY_FIELDS = [
  'food_energy', 'total_fat', 'saturated_fat', 'trans_fatty_acids',
  'cholesterol', 'sodium', 'carbohydrates', 'total_sugars',
  'total_dietary_fiber', 'protein',
];

// Red-label (סימון אדום) thresholds — mg/g per 100g solid or 100ml liquid.
// These are the current Israeli front-of-pack warning thresholds (in force
// since 2021). The label designer offers two labeling standards — תקן 1145
// (current Israeli) and EU Regulation 1169/2011 as adopted in Israel — and the red warning
// marks are an Israeli requirement RETAINED under BOTH (MoH reform Q&A), so
// these thresholds apply in either mode.
export const THRESHOLDS_SOLID = { sodium: 400, total_sugars: 10, saturated_fat: 4 };
export const THRESHOLDS_LIQUID = { sodium: 300, total_sugars: 5, saturated_fat: 3 };

// --- תקנה 1169/2011 (EU Regulation 1169/2011 as adopted into Israeli law) ---
// Adopted by amendment 10 to the Food Law; voluntary from 1.1.2025 and binding
// on everyone from 1.1.2028 (Ministry of Health notice 94419226, 19.2.2026).
// The Israeli front-of-pack red marks and the sugar-teaspoons line come from the
// Israeli nutrition-labelling regulations (2017) and still apply.

// Reference intakes of an average adult (EU 1169/2011 Annex XIII, Part B).
// There is NO reference intake for fibre, so fibre gets no %RI.
export const REFERENCE_INTAKES = {
  energy_kcal: 2000, energy_kj: 8400,
  total_fat: 70, saturated_fat: 20,
  carbohydrates: 260, total_sugars: 90,
  protein: 50, salt: 6,
};

// Energy conversion factors per gram (EU 1169/2011 Annex XIV). kJ and kcal are
// each computed from the nutrients — not kcal × 4.184. Carbohydrate here is
// available carbohydrate (the database lists fibre separately) and includes
// polyols, as in EU 1169 Annex I.
export const ENERGY_FACTORS = {
  carbohydrates: { kj: 17, kcal: 4 },
  sugar_alcohols: { kj: 10, kcal: 2.4 },
  protein: { kj: 17, kcal: 4 },
  total_fat: { kj: 37, kcal: 9 },
  alcohol: { kj: 29, kcal: 7 },
  total_dietary_fiber: { kj: 8, kcal: 2 },
};

// Energy per 100 g/ml by Annex XIV. Returns unrounded { kj, kcal }.
// In the database (as in EU 1169) "carbohydrates" INCLUDES polyols, so the
// 17 kJ / 4 kcal factor applies to carbohydrates minus polyols, and polyols get
// their own 10 kJ / 2.4 kcal.
export function euEnergy(n) {
  const g = (field) => Math.max(0, Number(n && n[field]) || 0);
  const polyols = Math.min(g('sugar_alcohols'), g('carbohydrates'));
  const grams = {
    carbohydrates: g('carbohydrates') - polyols,
    sugar_alcohols: polyols,
    protein: g('protein'),
    total_fat: g('total_fat'),
    alcohol: g('alcohol'),
    total_dietary_fiber: g('total_dietary_fiber'),
  };
  let kj = 0; let kcal = 0;
  for (const [field, f] of Object.entries(ENERGY_FACTORS)) {
    kj += grams[field] * f.kj; kcal += grams[field] * f.kcal;
  }
  return { kj, kcal };
}

// Salt (g) = sodium (g) × 2.5. Sodium is stored in mg, so divide by 1000 first.
export function saltFromSodiumMg(sodiumMg) {
  return ((Number(sodiumMg) || 0) / 1000) * 2.5;
}

// Rounding for the nutrition declaration, per the European Commission guidance
// document on tolerances (Dec 2012), Table 4 — the guide the Israeli Ministry of
// Health Q&A points to. Returns the printed string (without the unit).
//   kind: 'energy' | 'macro' (fat, carbohydrate, sugars, fibre, protein)
//         | 'saturates' | 'salt'
export function euRound(kind, value) {
  const v = Math.max(0, Number(value) || 0);
  const oneDecimal = (x) => (Math.round(x * 10) / 10).toFixed(1);
  switch (kind) {
    case 'energy':
      return String(Math.round(v));
    // Round first, then choose the format, so 9.96 g prints "10", not "10.0".
    case 'macro':
      if (v <= 0.5) return '0';
      return Math.round(v * 10) / 10 >= 10 ? String(Math.round(v)) : oneDecimal(v);
    case 'saturates':
      if (v <= 0.1) return '0';
      return Math.round(v * 10) / 10 >= 10 ? String(Math.round(v)) : oneDecimal(v);
    case 'salt':
      if (v <= 0.0125) return '0';
      return Math.round(v * 100) / 100 >= 1 ? oneDecimal(v) : (Math.round(v * 100) / 100).toFixed(2);
    default:
      return String(v);
  }
}

// Sugar teaspoons (Israeli nutrition-labelling regulations): 4 g sugars = 1 tsp.
export const GRAMS_SUGAR_PER_TEASPOON = 4;

// The 14 allergens of EU 1169/2011 Annex II, which become the Israeli list
// under the adopted rules. `keywords` are matched as whole Hebrew words (a
// one-letter prefix ו/ה/ב/ל/מ/ש/כ is allowed), so "דג" (fish) no longer matches
// "דגנים" (cereals) and "חלב" (milk) no longer matches "חלבון" (protein).
// A keyword starting with "^" matches only as the ingredient's first word: "לבנה"
// is labane as a noun but "white" as an adjective ("שעועית לבנה").
// `exclude` phrases are removed from the text before matching (e.g. "חלב קוקוס"
// is not milk, "אגוז מוסקט" is not a nut).
export const IL_ALLERGENS = [
  { he: 'דגנים המכילים גלוטן',
    keywords: ['גלוטן', 'חיטה', 'חיטים', 'שיפון', 'שעורה', 'שעורים', 'גריסים', 'שיבולת שועל', 'כוסמין', 'קמוט', 'סולת', 'בורגול', 'פריקה', 'קוסקוס', 'פתיתים', 'פסטה', 'אטריות', 'לחם', 'פירורי לחם', 'סייטן', 'מלט', 'לתת', 'דגן', 'דגנים', 'דגני', 'קמח'],
    exclude: ['קמח אורז', 'קמח תירס', 'קמח תפוחי אדמה', 'קמח כוסמת', 'קמח חומוס', 'קמח שקדים', 'קמח קוקוס', 'קמח סויה', 'קמח עדשים', 'קמח טף', 'קמח קינואה', 'קמח טפיוקה', 'אטריות אורז', 'פסטה אורז', 'דגני תירס', 'פירורי שקדים'] },
  { he: 'סרטנים', keywords: ['סרטן', 'סרטנים', 'סרטני', 'שרימפס', 'חסילון', 'חסילונים', 'לובסטר', 'לנגוסטינו'] },
  // Annex II eggs = eggs of farmed birds (MoH allergen guide); fish roe is fish.
  { he: 'ביצים', keywords: ['ביצה', 'ביצים', 'ביצי', 'חלמון', 'חלמונים', 'אלבומין', 'מיונז', 'ליזוזים'], exclude: ['ביצי דגים', 'ביצי סלמון'] },
  { he: 'דגים', keywords: ['דג', 'דגים', 'דגי', 'ביצי דגים', 'איקרא', 'קוויאר', 'טונה', 'סלמון', 'אנשובי', 'מקרל', 'סרדין', 'סרדינים', 'בקלה', 'אמנון', 'מושט', 'לברק', 'דניס', 'הרינג', 'פורל', 'קוד'] },
  { he: 'בוטנים', keywords: ['בוטן', 'בוטנים', 'אגוזי אדמה'] },
  { he: 'סויה', keywords: ['סויה', 'סויא', 'טופו', 'אדממה', 'מיסו', 'טמפה'] },
  { he: 'חלב', keywords: ['חלב', 'חלבי', 'חלבית', 'חלביים', 'חלביות', '^לבנה', 'לאבנה', 'מוצרלה', 'פרמזן', 'ריקוטה', 'מסקרפונה', 'קשקבל', 'לקטוז', 'גבינה', 'גבינת', 'גבינות', 'חמאה', 'חמאת', 'שמנת', 'יוגורט', 'קזאין', 'קזאינט', 'מי גבינה', 'קפיר'],
    exclude: ['חלב קוקוס', 'חלב שקדים', 'חלב סויה', 'חלב אורז', 'חלב שיבולת שועל', 'חמאת בוטנים', 'חמאת שקדים', 'חמאת קקאו', 'חמאת קשיו', 'חמאת אגוזים', 'חלב צמחי', 'גבינה טבעונית', 'לבן ביצה', 'איקרא לבנה'] },
  { he: 'אגוזים', keywords: ['אגוז', 'אגוזים', 'אגוזי', 'שקד', 'שקדים', 'לוז', 'קשיו', 'פקאן', 'פיסטוק', 'פיסטוקים', 'מקדמיה', 'מרציפן', 'פרלין'],
    exclude: ['אגוז מוסקט', 'אגוזי מוסקט', 'אגוז קוקוס', 'אגוזי קוקוס', 'אגוזי אדמה'] },
  { he: 'סלרי', keywords: ['סלרי', 'כרפס'] },
  { he: 'חרדל', keywords: ['חרדל'] },
  { he: 'שומשום', keywords: ['שומשום', 'סומסום', 'טחינה', 'חלווה'] },
  { he: 'גופרית דו-חמצנית וסולפיטים', keywords: ['סולפיט', 'סולפיטים', 'גופרית', 'ביסולפיט', 'מטאביסולפיט', 'מטה ביסולפיט', 'E220', 'E221', 'E222', 'E223', 'E224', 'E225', 'E226', 'E227', 'E228'] },
  { he: 'תורמוס', keywords: ['תורמוס', 'לופין'] },
  { he: 'רכיכות', keywords: ['רכיכה', 'רכיכות', 'צדפה', 'צדפות', 'קלמרי', 'קלמארי', 'תמנון', 'חילזון', 'שבלול', 'מולים', 'סקאלופ'] },
];

const HEB_PREFIXES = 'והבלמשכ';
const tokenize = (str) => String(str || '').toUpperCase()
  .replace(/[^֐-׿A-Z0-9]+/g, ' ')   // punctuation, maqaf, hyphens → space
  .replace(/[֑-ׇ]/g, '')            // strip niqqud
  .trim().split(/\s+/).filter(Boolean);

// True if `tokens` contains the keyword's words in sequence (whole words; the
// first word may carry one Hebrew prefix letter).
function hasPhrase(tokens, kwTokens, startOnly = false) {
  for (let i = 0; i + kwTokens.length <= tokens.length; i++) {
    if (startOnly && i > 0) break;
    const first = tokens[i];
    const firstOk = first === kwTokens[0]
      || (first.length > 1 && HEB_PREFIXES.includes(first[0]) && first.slice(1) === kwTokens[0]);
    if (!firstOk) continue;
    let ok = true;
    for (let j = 1; j < kwTokens.length; j++) if (tokens[i + j] !== kwTokens[j]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

// Remove every occurrence of the phrase from the token list.
function removePhrase(tokens, phTokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    if (hasPhrase(tokens.slice(i, i + phTokens.length), phTokens)) { i += phTokens.length - 1; continue; }
    out.push(tokens[i]);
  }
  return out;
}

// The Annex II allergen categories (Hebrew names) found in an ingredient name.
export function findAllergens(name) {
  const base = tokenize(name);
  const found = [];
  for (const a of IL_ALLERGENS) {
    let tokens = base;
    for (const ex of a.exclude || []) tokens = removePhrase(tokens, tokenize(ex));
    if (a.keywords.some((k) => (k.startsWith('^')
      ? hasPhrase(tokens, tokenize(k.slice(1)), true)
      : hasPhrase(tokens, tokenize(k))))) found.push(a.he);
  }
  return found;
}

// Art. 21(1)(a) + MoH allergen guide (29.6.2025): the ingredient must refer
// clearly to the Annex II name — "טחינה (שומשום)", "קזאין (חלב)"; a gluten
// cereal must be named (חיטה / שיפון / שעורה / שיבולת שועל) and the Ministry
// recommends "מכיל גלוטן" right after it ("קמח חיטה: מכיל גלוטן"); nuts must
// be named by kind. Returns { fixed, notes }: `fixed` is the suggested
// ingredient text (null if nothing to add), `notes` what the user must check.
const ANNEX_NAMES = {
  'סרטנים': ['סרטנים', 'סרטן'], 'ביצים': ['ביצים', 'ביצה'], 'דגים': ['דגים', 'דג'],
  'בוטנים': ['בוטנים', 'בוטן'], 'סויה': ['סויה'], 'חלב': ['חלב'],
  'סלרי': ['סלרי'], 'חרדל': ['חרדל'], 'שומשום': ['שומשום'],
  'גופרית דו-חמצנית וסולפיטים': ['סולפיטים', 'סולפיט', 'גופרית'],
  'תורמוס': ['תורמוס'], 'רכיכות': ['רכיכות', 'רכיכה'],
};
const GLUTEN_CEREALS = ['חיטה', 'שיפון', 'שעורה', 'שיבולת שועל'];
const WHEAT_KINDS = ['כוסמין', 'דורום', 'קמוט'];
const NUT_KINDS = ['שקדים', 'שקד', 'אגוזי לוז', 'לוז', 'אגוזי מלך', 'קשיו', 'אגוזי פקאן', 'פקאן', 'אגוזי ברזיל', 'פיסטוק', 'פיסטוקים', 'מקדמיה', 'אגוזי קווינסלנד'];

export function allergenNameFix(name) {
  const text = String(name || '').trim();
  const tokens = tokenize(text);
  const has = (w) => hasPhrase(tokens, tokenize(w));
  const adds = []; const notes = []; let glutenSuffix = '';
  for (const a of findAllergens(text)) {
    if (a === 'דגנים המכילים גלוטן') {
      if (has('מכיל גלוטן') || has('ללא גלוטן')) continue;
      const cereal = GLUTEN_CEREALS.find(has);
      if (cereal) glutenSuffix = ': מכיל גלוטן';
      else if (WHEAT_KINDS.some(has)) adds.push('חיטה: מכיל גלוטן');
      else if (has('לתת') || has('מלט')) { adds.push('שעורה: מכיל גלוטן'); notes.push(`${text}: בדקו שהלתת מן השעורה`); }
      else if (has('דגנים') || has('דגני') || has('דגן')) notes.push(`${text}: ציינו איזה דגן (חיטה, שיפון, שעורה, שיבולת שועל)`);
      else { adds.push('חיטה: מכיל גלוטן'); notes.push(`${text}: בדקו שהדגן הוא חיטה`); }
    } else if (a === 'אגוזים') {
      if (NUT_KINDS.some(has)) continue;
      if (has('מרציפן')) adds.push('שקדים');
      else if (has('פרלין')) { adds.push('אגוזי לוז'); notes.push(`${text}: בדקו את סוג האגוז`); }
      else notes.push(`${text}: ציינו את סוג האגוז (שקדים, אגוזי לוז, אגוזי מלך, קשיו, פקאן, ברזיל, פיסטוק, מקדמיה)`);
    } else if (!(ANNEX_NAMES[a] || [a]).some(has)) {
      adds.push((ANNEX_NAMES[a] || [a])[0]);
    }
  }
  if (!adds.length && !glutenSuffix) return { fixed: null, notes };
  return { fixed: `${text}${glutenSuffix}${adds.length ? ` (${adds.join(', ')})` : ''}`, notes };
}

// Operators available in advanced search (Hebrew label -> SQL).
export const SEARCH_OPERATORS = ['שווה', 'גדול מ', 'קטן מ', 'גדול שווה', 'קטן שווה', 'בין'];
