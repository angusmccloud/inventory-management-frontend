import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import RecipeForm from '@/components/recipes/RecipeForm';
import RecipeView from '@/components/recipes/RecipeView';
import ShareRecipeModal from '@/components/recipes/ShareRecipeModal';
import ShopRecipeModal from '@/components/recipes/ShopRecipeModal';
import ImportRecipe from '@/components/recipes/ImportRecipe';
import * as api from '@/lib/api/recipes';
import { toRecipeDraft } from '@/lib/quantity';
import { ApiClientError } from '@/lib/api-client';
import type { Recipe, RecipeContent, RecipeLabels } from '@/types/recipe';

jest.mock('@/lib/api/recipes');
const mockSnackbar = jest.fn();
jest.mock('@/contexts/SnackbarContext', () => ({
  useSnackbar: () => ({ showSnackbar: mockSnackbar }),
}));

const mocked = api as jest.Mocked<typeof api>;

const recipe: Recipe = {
  recipeId: 'r1',
  familyId: 'f1',
  shareId: null,
  version: 3,
  createdAt: '',
  updatedAt: '',
  title: 'Tofu bowl',
  description: null,
  servings: 2,
  ingredients: [
    {
      name: 'tofu',
      note: 'pressed',
      group: 'Bowl',
      amounts: [{ quantity: 1, quantityMax: null, unit: 'block' }],
    },
    {
      name: 'soy sauce',
      note: null,
      group: 'Sauce',
      amounts: [{ quantity: 0.25, quantityMax: null, unit: 'cup' }],
    },
    { name: 'salt', note: null, group: 'Sauce', amounts: [] },
  ],
  steps: [{ heading: 'Fry', text: 'Fry with 1/4 cup sauce' }],
  categoryId: 'c1',
  tagIds: ['t1'],
};

const labels: RecipeLabels = {
  categories: [
    { labelId: 'c2', name: 'Dessert' },
    { labelId: 'c1', name: 'Dinner' },
  ],
  tags: [
    { labelId: 't1', name: 'Fast' },
    { labelId: 't2', name: 'One-pan' },
  ],
};

beforeAll(() => {
  Object.defineProperty(globalThis.crypto, 'randomUUID', {
    configurable: true,
    value: () => '11111111-1111-4111-8111-111111111111',
  });
});
beforeEach(() => jest.clearAllMocks());

function Page({ content }: { content: RecipeContent }) {
  const [scale, setScale] = useState(1);
  return <RecipeView recipe={content} scale={scale} onScaleChange={setScale} />;
}

describe('RecipeView', () => {
  it('scales by people', () => {
    render(<Page content={recipe} />);
    expect(screen.getByText('¼ cup')).toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('People'), { target: { value: '6' } });

    expect(screen.getByText('¾ cup')).toBeInTheDocument();
    expect(screen.getByText('3 blocks')).toBeInTheDocument();
    expect(screen.getByText('Serves 2')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('original recipe, which serves 2');
    expect(screen.getByRole('button', { name: 'Triple' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('halves, doubles and steps one person at a time', () => {
    render(<Page content={recipe} />);
    fireEvent.click(screen.getByRole('button', { name: 'Double' }));
    expect(screen.getByLabelText('People')).toHaveValue('4');
    fireEvent.click(screen.getByRole('button', { name: 'More people' }));
    expect(screen.getByLabelText('People')).toHaveValue('5');
    fireEvent.click(screen.getByRole('button', { name: 'Half' }));
    expect(screen.getByLabelText('People')).toHaveValue('1');
    expect(screen.getByRole('button', { name: 'Fewer people' })).toBeDisabled();
  });

  it('keeps the last good amount while the box is empty or nonsense', () => {
    render(<Page content={recipe} />);
    const box = screen.getByLabelText('People');
    fireEvent.change(box, { target: { value: '4' } });
    fireEvent.change(box, { target: { value: '' } });
    expect(box).toHaveValue('');
    expect(screen.getByText('½ cup')).toBeInTheDocument();
    fireEvent.blur(box);
    expect(box).toHaveValue('4');
  });

  it('scales by a multiple when the recipe does not say how many it serves', () => {
    render(<Page content={{ ...recipe, servings: null }} />);
    fireEvent.change(screen.getByLabelText('Multiply by'), { target: { value: '1 1/2' } });
    expect(screen.getByText('⅜ cup')).toBeInTheDocument();
  });

  it('shows recipe text as plain text', () => {
    render(
      <Page content={{ ...recipe, steps: [{ heading: null, text: '<img src=x> [a](b)' }] }} />
    );
    expect(screen.getByText('<img src=x> [a](b)')).toBeInTheDocument();
  });
});

describe('ShopRecipeModal', () => {
  const rows = [
    {
      key: 'pepper',
      name: 'pepper',
      amounts: [{ quantity: 2, unit: null }],
      onList: { amounts: [{ quantity: 1, unit: null }] },
      inInventory: false,
    },
    { key: 'salt', name: 'salt', amounts: [], onList: null, inInventory: true },
  ];
  const open = async (onClose = jest.fn()) => {
    render(<ShopRecipeModal recipe={recipe} scale={2} onClose={onClose} />);
    await screen.findByLabelText('2 pepper');
    return onClose;
  };

  beforeEach(() => mocked.reviewRecipeShopping.mockResolvedValue({ recipeVersion: 3, rows }));

  it('checks everything, badges what is on hand, and adds what stays checked', async () => {
    mocked.addRecipeToShopping.mockResolvedValue({ added: ['pepper'], failed: [] });
    const onClose = await open();
    expect(screen.getAllByRole('checkbox').every((box) => (box as HTMLInputElement).checked)).toBe(
      true
    );
    expect(screen.getByText('1 on list')).toBeInTheDocument();
    expect(screen.getByText('In inventory')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('salt'));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 to list' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocked.addRecipeToShopping).toHaveBeenCalledWith(
      'f1',
      'r1',
      expect.objectContaining({ scale: 2, recipeVersion: 3, keys: ['pepper'] })
    );
  });

  it('cannot add nothing', async () => {
    await open();
    screen.getAllByRole('checkbox').forEach((box) => fireEvent.click(box));
    expect(screen.getByRole('button', { name: 'Add to list' })).toBeDisabled();
  });

  it('retries only what failed, as the same request', async () => {
    mocked.addRecipeToShopping
      .mockResolvedValueOnce({ added: ['pepper'], failed: ['salt'] })
      .mockResolvedValueOnce({ added: ['salt'], failed: [] });
    const onClose = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 to list' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Add 1 to list' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [first, second] = mocked.addRecipeToShopping.mock.calls.map((call) => call[2]);
    expect(second?.keys).toEqual(['salt']);
    expect(second?.requestId).toBe(first?.requestId);
  });

  it('asks for a fresh review when the recipe changed', async () => {
    mocked.addRecipeToShopping.mockRejectedValue(new ApiClientError('Changed', 409, 'CONFLICT'));
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 to list' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reload ingredients' }));
    await screen.findByRole('button', { name: 'Add 2 to list' });
    expect(mocked.reviewRecipeShopping).toHaveBeenCalledTimes(2);
  });
});

describe('ShareRecipeModal', () => {
  const props = { onChange: jest.fn(), onClose: jest.fn() };

  it('creates a link', async () => {
    mocked.shareRecipe.mockResolvedValue('abc');
    render(<ShareRecipeModal recipe={recipe} isAdmin={false} {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create link' }));
    await waitFor(() => expect(props.onChange).toHaveBeenCalledWith('abc'));
  });

  it('lets only admins turn it off, after confirming', async () => {
    const shared = { ...recipe, shareId: 'abc' };
    const { unmount } = render(<ShareRecipeModal recipe={shared} isAdmin={false} {...props} />);
    expect(screen.getByLabelText('Link')).toHaveValue('http://localhost/r/abc');
    expect(screen.queryByRole('button', { name: 'Turn off link' })).not.toBeInTheDocument();
    unmount();

    render(<ShareRecipeModal recipe={shared} isAdmin {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Turn off link' }));
    expect(mocked.stopSharingRecipe).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Stop sharing' }));
    await waitFor(() => expect(props.onChange).toHaveBeenCalledWith(null));
  });
});

describe('RecipeForm', () => {
  const type = (label: string | RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

  it('saves an edited recipe unchanged when nothing was touched', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <RecipeForm
        initial={toRecipeDraft(recipe)}
        labels={labels}
        submitLabel="Save"
        onSubmit={onSubmit}
        onCancel={jest.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const { title, description, servings, ingredients, steps, categoryId, tagIds } = recipe;
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title,
        description,
        servings,
        ingredients,
        steps,
        categoryId,
        tagIds,
      })
    );
  });

  it('builds a new recipe, ignoring blank lines', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <RecipeForm labels={labels} submitLabel="Save" onSubmit={onSubmit} onCancel={jest.fn()} />
    );
    type(/^Title/, 'Eggs');
    type('Amount of ingredient 1', '2-3');
    type('Name of ingredient 1', 'eggs');
    type('Step 1 directions', 'Boil');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Eggs',
        description: null,
        servings: null,
        ingredients: [
          {
            name: 'eggs',
            note: null,
            group: null,
            amounts: [{ quantity: 2, quantityMax: 3, unit: null }],
          },
        ],
        steps: [{ heading: null, text: 'Boil' }],
        categoryId: null,
        tagIds: [],
      })
    );
  });

  it('sets one category and any number of tags', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <RecipeForm
        initial={toRecipeDraft(recipe)}
        labels={labels}
        submitLabel="Save"
        onSubmit={onSubmit}
        onCancel={jest.fn()}
      />
    );
    type('Category', 'c2');
    fireEvent.click(screen.getByLabelText('One-pan'));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'c2', tagIds: ['t1', 't2'] })
      )
    );
  });

  it('keeps the category and tags when they could not be loaded', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <RecipeForm
        initial={toRecipeDraft(recipe)}
        labels={null}
        labelsError="Could not load"
        submitLabel="Save"
        onSubmit={onSubmit}
        onCancel={jest.fn()}
      />
    );
    expect(screen.getByText('Could not load')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'c1', tagIds: ['t1'] })
      )
    );
  });

  it('explains an amount it cannot read, and keeps what was typed when saving fails', async () => {
    const onSubmit = jest.fn().mockRejectedValue(new Error('Offline'));
    render(
      <RecipeForm
        initial={toRecipeDraft(recipe)}
        labels={labels}
        submitLabel="Save"
        onSubmit={onSubmit}
        onCancel={jest.fn()}
      />
    );
    type('Amount of tofu', 'some');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Try 2, 1 1/2 cups or 2-3')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    type('Amount of tofu', '2 blocks');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    expect(screen.getByLabelText('Amount of tofu')).toHaveValue('2 blocks');
  });

  it('adds, moves and removes ingredients', () => {
    render(
      <RecipeForm
        initial={toRecipeDraft(recipe)}
        labels={labels}
        submitLabel="Save"
        onSubmit={jest.fn()}
        onCancel={jest.fn()}
      />
    );
    const sauce = screen.getByRole('group', { name: 'Sauce' });
    const names = () =>
      within(sauce)
        .getAllByLabelText(/^Name of/)
        .map((box) => (box as HTMLInputElement).value);
    fireEvent.click(within(sauce).getByRole('button', { name: 'Move salt up' }));
    expect(names()).toEqual(['salt', 'soy sauce']);
    fireEvent.keyDown(within(sauce).getByLabelText('Name of salt'), { key: 'Enter' });
    expect(names()).toEqual(['salt', '', 'soy sauce']);
    fireEvent.click(within(sauce).getByRole('button', { name: 'Remove salt' }));
    expect(names()).toEqual(['', 'soy sauce']);
  });
});

describe('ImportRecipe', () => {
  const paste = async (expected: RegExp) => {
    const onImport = jest.fn();
    render(<ImportRecipe familyId="f1" onImport={onImport} />);
    fireEvent.change(screen.getByLabelText('Paste a recipe'), { target: { value: 'My soup' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fill in the form' }));
    await screen.findByText(expected);
    expect(screen.getByLabelText('Paste a recipe')).toHaveValue('My soup');
    return onImport;
  };

  it('passes on the recipe and says when the title is a suggestion', async () => {
    const imported = { ...toRecipeDraft(recipe), titleIsSuggested: true };
    mocked.importRecipe.mockResolvedValue(imported);
    expect(await paste(/we suggested one/)).toHaveBeenCalledWith(imported);
  });

  it.each([
    ['no recipe is found', () => mocked.importRecipe.mockResolvedValue(null), /couldn't find/],
    [
      'the service is down',
      () => mocked.importRecipe.mockRejectedValue(new ApiClientError('Try again', 503, 'X')),
      /Try again/,
    ],
    [
      'the limit is reached',
      () =>
        mocked.importRecipe.mockRejectedValue(
          new ApiClientError('Limit.', 429, 'X', { resetsAt: '2026-12-31T00:00:00.000Z' })
        ),
      /You can import again from/,
    ],
  ])('keeps the text and explains when %s', async (_name, arrange, expected) => {
    arrange();
    expect(await paste(expected)).not.toHaveBeenCalled();
  });

  it('shows an imported amount it cannot read, so that it can be fixed', () => {
    const draft = {
      ...toRecipeDraft(recipe),
      ingredients: [{ amount: 'a pinch', name: 'salt', note: null, group: null }],
    };
    render(
      <RecipeForm
        initial={draft}
        labels={labels}
        submitLabel="Save"
        onSubmit={jest.fn()}
        onCancel={jest.fn()}
      />
    );
    expect(screen.getByLabelText('Amount of salt')).toHaveValue('a pinch');
    expect(screen.getByText('Try 2, 1 1/2 cups or 2-3')).toBeInTheDocument();
  });
});
