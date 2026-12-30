import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import RecipesPage from '@/app/(dashboard)/recipes/page';
import RecipeLabelManager from '@/components/recipes/RecipeLabelManager';
import * as api from '@/lib/api/recipes';
import { ApiClientError } from '@/lib/api-client';
import type { RecipeLabels } from '@/types/recipe';

jest.mock('@/lib/api/recipes');
const mockSnackbar = jest.fn();
jest.mock('@/contexts/SnackbarContext', () => ({
  useSnackbar: () => ({ showSnackbar: mockSnackbar }),
}));
jest.mock('@/lib/auth', () => ({
  getUserContext: () => ({ familyId: 'f1', memberId: 'm1', role: 'suggester' }),
}));

const mocked = api as jest.Mocked<typeof api>;
const labels: RecipeLabels = {
  categories: [
    { labelId: 'c1', name: 'Dinner' },
    { labelId: 'c2', name: 'Unused' },
  ],
  tags: [
    { labelId: 't1', name: 'Fast' },
    { labelId: 't2', name: 'One-pan' },
  ],
};

beforeEach(() => jest.clearAllMocks());

describe('RecipeLabelManager', () => {
  const reload = jest.fn().mockResolvedValue(undefined);
  const onAddingChange = jest.fn();
  const show = (isAdding = false, shown: RecipeLabels = labels) =>
    render(
      <RecipeLabelManager
        familyId="f1"
        kind="tag"
        source={{ labels: shown, error: null, reload }}
        isAdding={isAdding}
        onAddingChange={onAddingChange}
      />
    );
  const nameBox = () => screen.getByLabelText(/^Name/);

  it('adds several in a row with Enter, then closes with the button', async () => {
    show(true);
    fireEvent.change(nameBox(), { target: { value: ' Holidays ' } });
    fireEvent.keyDown(nameBox(), { key: 'Enter' });
    expect(await screen.findByText('Added Holidays')).toBeInTheDocument();
    expect(mocked.createRecipeLabel).toHaveBeenCalledWith('f1', 'tag', 'Holidays');
    expect(nameBox()).toHaveValue('');
    expect(onAddingChange).not.toHaveBeenCalled();

    fireEvent.change(nameBox(), { target: { value: 'Vegetarian' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));
    await waitFor(() => expect(onAddingChange).toHaveBeenCalledWith(false));
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('keeps what was typed when the name is taken', async () => {
    mocked.createRecipeLabel.mockRejectedValueOnce(
      new ApiClientError('You already have a tag called Fast.', 409, 'CONFLICT')
    );
    show(true);
    fireEvent.change(nameBox(), { target: { value: 'fast' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));
    expect(await screen.findByText('You already have a tag called Fast.')).toBeInTheDocument();
    expect(nameBox()).toHaveValue('fast');
  });

  it('renames', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Rename Fast' }));
    expect(nameBox()).toHaveValue('Fast');
    fireEvent.change(nameBox(), { target: { value: 'Quick' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mocked.renameRecipeLabel).toHaveBeenCalledWith('f1', 't1', 'Quick'));
  });

  it('asks before deleting', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Fast' }));
    expect(mocked.deleteRecipeLabel).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(mocked.deleteRecipeLabel).toHaveBeenCalledWith('f1', 't1'));
  });

  it('invites a first one', () => {
    show(false, { categories: [], tags: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));
    expect(onAddingChange).toHaveBeenCalledWith(true);
  });
});

describe('recipe list', () => {
  const summary = (title: string, categoryId: string | null, tagIds: string[]) => ({
    recipeId: title,
    title,
    description: null,
    servings: null,
    updatedAt: '',
    categoryId,
    tagIds,
  });
  const titles = () => screen.queryAllByRole('heading', { level: 2 }).map((h) => h.textContent);

  beforeEach(() =>
    mocked.listRecipes.mockResolvedValue([
      summary('Fajitas', 'c1', ['t1', 't2']),
      summary('Ramen', 'c1', ['t1']),
      summary('Toast', null, ['deleted']),
    ])
  );

  it('filters by category and by every chosen tag', async () => {
    mocked.listRecipeLabels.mockResolvedValue(labels);
    render(<RecipesPage />);
    const category = await screen.findByLabelText('Category');
    expect(screen.queryByText('Unused')).not.toBeInTheDocument();

    fireEvent.change(category, { target: { value: 'c1' } });
    expect(titles()).toEqual(['Fajitas', 'Ramen']);
    fireEvent.click(screen.getByLabelText('Fast'));
    fireEvent.click(screen.getByLabelText('One-pan'));
    expect(titles()).toEqual(['Fajitas']);

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'zzz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search and filters' }));
    expect(titles()).toEqual(['Fajitas', 'Ramen', 'Toast']);
  });

  it('still lists recipes when categories and tags cannot be loaded', async () => {
    mocked.listRecipeLabels.mockRejectedValue(new Error('offline'));
    render(<RecipesPage />);
    expect(await screen.findByText(/couldn't load your recipe categories/)).toBeInTheDocument();
    expect(titles()).toHaveLength(3);
  });
});
