import {
  amountsToInput,
  formatAmount,
  formatAmounts,
  parseAmounts,
  parseQuantity,
  quantityToInput,
} from '@/lib/quantity';

const one = (quantity: number, unit: string | null = null, quantityMax: number | null = null) => ({
  quantity,
  quantityMax,
  unit,
});

describe('parseQuantity', () => {
  it.each([
    ['2', 2],
    ['0.5', 0.5],
    ['.5', 0.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['1½', 1.5],
    ['1 1⁄4', 1.25],
    [' 3 ', 3],
  ])('reads %s', (text, expected) => expect(parseQuantity(text)).toBeCloseTo(expected));

  it.each(['', '0', '1/0', '-1', 'two', '1 cup', '1/2/3', '1.2.3', '1e5'])(
    'does not accept "%s"',
    (text) => expect(parseQuantity(text)).toBeNull()
  );
});

describe('parseAmounts', () => {
  it.each([
    ['', []],
    ['1 1/2 cups', [one(1.5, 'cups')]],
    ['1½ cups', [one(1.5, 'cups')]],
    ['8oz', [one(8, 'oz')]],
    ['2-3', [one(2, null, 3)]],
    ['2 to 3 cloves', [one(2, 'cloves', 3)]],
    ['1/2–3/4 lb', [one(0.5, 'lb', 0.75)]],
    ['1-1/2 cups', [one(1.5, 'cups')]],
    ['1/4 cups + 2 tablespoons', [one(0.25, 'cups'), one(2, 'tablespoons')]],
    ['2 (3-ounce) packages', [one(2, '(3-ounce) packages')]],
    ['2 medium-large', [one(2, 'medium-large')]],
    ['3 tomatoes', [one(3, 'tomatoes')]],
  ])('reads "%s"', (text, expected) => expect(parseAmounts(text)).toEqual(expected));

  it.each(['some', '1 cup +', '5-3', '1/0 cup', '1+1+1+1'])('does not accept "%s"', (text) =>
    expect(parseAmounts(text)).toBeNull()
  );
});

describe('formatAmount', () => {
  it.each([
    ['¼ cup for 2 becomes ¾ cup for 6', one(0.25, 'cup'), 3, '¾ cup'],
    ['teaspoons', one(1, 'tsp'), 3, '3 tsp'],
    ['thirds', one(1 / 3, 'cup'), 2, '⅔ cup'],
    ['whole and part', one(1.75, 'cup'), 1, '1¾ cups'],
    ['a range', one(2, null, 3), 2, '4–6'],
    ['plural to singular', one(2, 'cups'), 0.5, '1 cup'],
    ['¼ cups', one(0.25, 'cups'), 1, '¼ cup'],
    ['other plurals', one(1, 'bunch'), 2, '2 bunches'],
    ['sizes are not plural', one(1, 'large'), 8, '8 large'],
    ['half an egg', one(1), 0.5, '½'],
    ['a sixth of an egg', one(1), 1 / 6, '⅙'],
    ['small cups become tablespoons', one(0.125, 'cup'), 0.5, '1 tbsp'],
    ['a sixth of a cup', one(0.5, 'cup'), 1 / 3, '2⅔ tbsp'],
    ['half a tablespoon', one(1, 'tbsp'), 0.5, '½ tbsp'],
    ['a sixteenth of a teaspoon', one(0.125, 'tsp'), 0.5, '1/16 tsp'],
    ['no neat fraction', one(1 / 3, 'cup'), 4 / 3, 'about ½ cup'],
    ['grams', one(125, 'g'), 0.5, '62.5 g'],
    ['only packages scale', one(2, '(3-ounce) packages'), 2, '4 (3-ounce) packages'],
  ])('%s', (_name, amount, scale, expected) => expect(formatAmount(amount, scale)).toBe(expected));

  it('keeps both units of a combined amount', () => {
    expect(formatAmounts([one(0.25, 'cups'), one(2, 'tbsp')], 2)).toBe('½ cup + 4 tbsp');
  });

  it('never shows zero, and never strays far without saying "about"', () => {
    for (const unit of [null, 'cup', 'tbsp', 'tsp', 'oz', 'g', 'kg']) {
      for (let value = 0.01; value < 20; value += 0.037) {
        const text = formatAmount(one(value, unit));
        expect(text).not.toMatch(/^(about )?0( |$)/);
        const [shown] = parseAmounts(text.replace('about ', '')) ?? [];
        const spoons = { cup: 48, tbsp: 3, tsp: 1 } as Record<string, number>;
        const size = (name: string | null) => spoons[(name ?? '').replace(/s$/, '')] ?? 1;
        const difference = Math.abs(
          (shown?.quantity ?? 0) * size(shown?.unit ?? null) - value * size(unit)
        );
        if (!text.startsWith('about')) expect(difference).toBeLessThan(0.01);
      }
    }
  });
});

describe('edit box text', () => {
  it.each([1, 0.5, 1.5, 1 / 3, 2 / 3, 0.375, 2.123, 5 / 6])('reads back %d unchanged', (value) => {
    expect(parseQuantity(quantityToInput(value))).toBeCloseTo(value, 9);
  });

  it('round-trips a whole amount', () => {
    const amounts = [one(1.5, 'cups', 2), one(1 / 3, 'tbsp')];
    expect(amountsToInput(amounts)).toBe('1 1/2-2 cups + 1/3 tbsp');
    expect(parseAmounts(amountsToInput(amounts))).toEqual(amounts);
  });
});
