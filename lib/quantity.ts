/**
 * Reading, scaling and showing cooking amounts
 * Feature: 018-recipes
 */

import type { RecipeAmount, RecipeInput, RecipeDraft, ShoppingAmount } from '@/types/recipe';

const GLYPHS: Record<string, string> = {
  '1/2': '½',
  '1/3': '⅓',
  '2/3': '⅔',
  '1/4': '¼',
  '3/4': '¾',
  '1/5': '⅕',
  '2/5': '⅖',
  '3/5': '⅗',
  '4/5': '⅘',
  '1/6': '⅙',
  '5/6': '⅚',
  '1/8': '⅛',
  '3/8': '⅜',
  '5/8': '⅝',
  '7/8': '⅞',
};

const EXACT = 0.0001;

export const QUANTITY_ERROR = 'Quantity must be a number, such as 2, 0.5 or 1 1/2';

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

const toPlainFractions = (text: string): string =>
  Object.entries(GLYPHS)
    .reduce((result, [plain, glyph]) => result.replaceAll(glyph, ` ${plain} `), text)
    .replace(/⁄/g, '/')
    .replace(/\s+/g, ' ')
    .trim();

const NUMBER = String.raw`(?:\d+ \d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|\.\d+)`;

const readNumber = (text: string): number | null => {
  const total = text.split(' ').reduce((sum, part) => {
    const [top, bottom] = part.split('/').map(Number);
    return sum + (bottom === undefined ? (top ?? NaN) : (top ?? NaN) / bottom);
  }, 0);
  return Number.isFinite(total) && total > 0 ? total : null;
};

/** Reads "2", "0.5", "1/2", "1 1/2" or "1½". Returns null for anything else. */
export const parseQuantity = (text: string): number | null => {
  const plain = toPlainFractions(text);
  return new RegExp(`^${NUMBER}$`).test(plain) ? readNumber(plain) : null;
};

const PART = new RegExp(`^(${NUMBER})(?: ?(?:-|–|—|to) ?(${NUMBER}))?(?![\\d/.])\\s*(.*)$`, 'i');

const parsePart = (text: string): RecipeAmount | null => {
  const match = PART.exec(toPlainFractions(text));
  if (!match?.[1]) return null;

  const low = readNumber(match[1]);
  const high = match[2] ? readNumber(match[2]) : null;
  if (low === null || (match[2] && high === null)) return null;

  const unit = match[3]?.trim() || null;
  if (high !== null && high < low) {
    // "1-1/2 cups" is how some recipes write 1½
    return Number.isInteger(low) && high < 1
      ? { quantity: low + high, quantityMax: null, unit }
      : null;
  }
  return { quantity: low, quantityMax: high !== null && high > low ? high : null, unit };
};

/**
 * Reads an ingredient's amount: "1 1/2 cups", "2-3", "1/4 cup + 2 tbsp".
 * Blank text means no amount. Returns null when it cannot be understood.
 */
export const parseAmounts = (text: string): RecipeAmount[] | null => {
  if (!text.trim()) return [];
  const amounts = text.split('+').map(parsePart);
  return amounts.length <= 3 && amounts.every((amount) => amount !== null) ? amounts : null;
};

// ---------------------------------------------------------------------------
// Showing
// ---------------------------------------------------------------------------

type Measure = 'tsp' | 'tbsp' | 'cup' | 'decimal' | 'weight' | 'other';

const MEASURES: Record<string, Measure> = {
  t: 'tsp',
  tsp: 'tsp',
  teaspoon: 'tsp',
  tbsp: 'tbsp',
  tbs: 'tbsp',
  tablespoon: 'tbsp',
  c: 'cup',
  cup: 'cup',
  oz: 'weight',
  ounce: 'weight',
  lb: 'weight',
  pound: 'weight',
  g: 'decimal',
  gram: 'decimal',
  kg: 'decimal',
  kilogram: 'decimal',
  ml: 'decimal',
  milliliter: 'decimal',
  millilitre: 'decimal',
  l: 'decimal',
  liter: 'decimal',
  litre: 'decimal',
};

const measureOf = (unit: string | null): Measure => {
  if (unit === 'T') return 'tbsp';
  const name = (unit ?? '').toLowerCase().replace(/\.$/, '');
  return MEASURES[name] ?? MEASURES[name.replace(/s$/, '')] ?? 'other';
};

const KITCHEN = [1, 2, 3, 4, 8];
const COUNTED = [1, 2, 3, 4, 5, 6, 8, 16];

const exactFraction = (value: number, denominators: number[]): string | null => {
  for (const bottom of denominators) {
    const top = Math.round(value * bottom);
    if (top > 0 && Math.abs(value - top / bottom) < EXACT) {
      const whole = Math.floor(top / bottom);
      const rest = top - whole * bottom;
      if (rest === 0) return String(whole);
      const glyph = GLYPHS[`${rest}/${bottom}`];
      if (glyph) return `${whole || ''}${glyph}`;
      return `${whole ? `${whole} ` : ''}${rest}/${bottom}`;
    }
  }
  return null;
};

const nearestFraction = (value: number): string => {
  const candidates = [8, 3].map((bottom) => Math.max(1, Math.round(value * bottom)) / bottom);
  if (value < 0.125) candidates.push(1 / 16);
  const nearest = candidates.reduce((best, next) =>
    Math.abs(next - value) < Math.abs(best - value) ? next : best
  );
  return exactFraction(nearest, [...KITCHEN, 16]) ?? String(nearest);
};

interface Shown {
  text: string;
  unit: string | null;
  about: boolean;
}

/** Smaller spoons to try when an amount is not a neat fraction of its own unit. */
const SMALLER: Partial<Record<Measure, { unit: string; per: number; most: number }[]>> = {
  cup: [
    { unit: 'tbsp', per: 16, most: 8 },
    { unit: 'tsp', per: 48, most: 6 },
  ],
  tbsp: [{ unit: 'tsp', per: 3, most: 6 }],
};

const show = (value: number, unit: string | null): Shown => {
  const measure = measureOf(unit);
  if (measure === 'decimal') {
    const places = value < 10 ? 2 : 1;
    const rounded = Number(value.toFixed(places));
    return rounded > 0
      ? { text: String(rounded), unit, about: Math.abs(rounded - value) > EXACT }
      : { text: '0.01', unit, about: true };
  }

  const exact = exactFraction(
    value,
    measure === 'other' ? COUNTED : measure === 'tsp' ? [...KITCHEN, 16] : KITCHEN
  );
  if (exact) return { text: exact, unit, about: false };

  for (const smaller of SMALLER[measure] ?? []) {
    const converted = value * smaller.per;
    const text = converted <= smaller.most ? exactFraction(converted, KITCHEN) : null;
    if (text) return { text, unit: smaller.unit, about: false };
  }
  return { text: nearestFraction(value), unit, about: true };
};

const NEVER_PLURAL =
  /^(t|tsp|tbsp|tbs|c|oz|lb|g|kg|ml|l|each|ea|whole|small|medium|large|.*-(small|large))\.?$/i;

/** "cup" or "cups" to suit the amount. Abbreviations and sizes stay as written. */
const inflect = (unit: string, plural: boolean): string => {
  if (NEVER_PLURAL.test(unit) || !/[a-z]$/i.test(unit)) return unit;
  const isPlural = /[^su]s$/i.test(unit);
  if (plural === isPlural) return unit;
  if (plural) return /(ch|sh|x|s)$/i.test(unit) ? `${unit}es` : `${unit}s`;
  if (/leaves$/i.test(unit)) return unit.replace(/ves$/i, 'f');
  return unit.replace(/(ch|sh|x)es$/i, '$1').replace(/s$/i, '');
};

/** Shows an amount the way a cook would write it, such as "¾ cup" or "4–6". */
export const formatAmount = (
  amount: ShoppingAmount & { quantityMax?: number | null },
  scale = 1
): string => {
  const low = show(amount.quantity * scale, amount.unit);
  const highValue = amount.quantityMax ? amount.quantityMax * scale : null;
  let high = highValue ? show(highValue, amount.unit) : null;
  let first = low;

  if (high && highValue && high.unit !== low.unit) {
    // Keep both ends of a range in the unit the recipe uses
    first = { text: nearestFraction(amount.quantity * scale), unit: amount.unit, about: true };
    high = { text: nearestFraction(highValue), unit: amount.unit, about: true };
  }

  const sameText = high?.text === first.text;
  const number = high && !sameText ? `${first.text}–${high.text}` : first.text;
  const isMoreThanOne =
    first.unit === amount.unit ? (highValue ?? amount.quantity * scale) > 1 + EXACT : true;
  const unit = first.unit ? ` ${inflect(first.unit, isMoreThanOne)}` : '';
  return `${first.about || high?.about ? 'about ' : ''}${number}${unit}`;
};

export const formatAmounts = (
  amounts: (ShoppingAmount & { quantityMax?: number | null })[],
  scale = 1
): string => amounts.map((amount) => formatAmount(amount, scale)).join(' + ');

/** Text for an edit box. Reading it back gives the same number. */
export const quantityToInput = (value: number): string => {
  for (const bottom of COUNTED) {
    const top = Math.round(value * bottom);
    if (top > 0 && Math.abs(value - top / bottom) < 1e-7) {
      const whole = Math.floor(top / bottom);
      const rest = top - whole * bottom;
      return [whole || '', rest ? `${rest}/${bottom}` : ''].filter(Boolean).join(' ');
    }
  }
  return String(value);
};

export const amountsToInput = (amounts: RecipeAmount[]): string =>
  amounts
    .map(({ quantity, quantityMax, unit }) =>
      [
        quantityToInput(quantity) + (quantityMax ? `-${quantityToInput(quantityMax)}` : ''),
        unit ?? '',
      ]
        .join(' ')
        .trim()
    )
    .join(' + ');

/** A saved recipe as text for the form. */
export const toRecipeDraft = (recipe: RecipeInput): RecipeDraft => ({
  title: recipe.title,
  description: recipe.description,
  servings: recipe.servings,
  steps: recipe.steps,
  categoryId: recipe.categoryId,
  tagIds: recipe.tagIds,
  ingredients: recipe.ingredients.map(({ amounts, ...ingredient }) => ({
    ...ingredient,
    amount: amountsToInput(amounts),
  })),
});
