import { fetchAuthSession, signIn, signOut } from 'aws-amplify/auth';
import { getUserContext, login } from '@/lib/auth';

jest.mock('aws-amplify', () => ({ Amplify: { configure: jest.fn() } }));
jest.mock('aws-amplify/auth', () => ({
  signIn: jest.fn(),
  signOut: jest.fn(),
  fetchAuthSession: jest.fn(),
}));

const token = (email: string): string =>
  `h.${btoa(JSON.stringify({ sub: 'member-1', email, 'custom:role': 'admin' }))}.s`;

const alreadySignedIn = Object.assign(new Error('There is already a signed in user.'), {
  name: 'UserAlreadyAuthenticatedException',
});
const signedIn = { isSignedIn: true, nextStep: { signInStep: 'DONE' } };

describe('login while Amplify still holds a session', () => {
  let session: string | null;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    session = 'old@example.com';
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.mocked(signOut).mockImplementation(async () => {
      session = null;
    });
    jest
      .mocked(fetchAuthSession)
      .mockImplementation(
        async () =>
          ({ tokens: session && { idToken: token(session), accessToken: 'access' } }) as never
      );
  });

  afterEach(() => jest.restoreAllMocks());

  it('signs in as the person who typed their details, without logging an error', async () => {
    jest.mocked(signIn).mockImplementation(async ({ username }) => {
      if (session) throw alreadySignedIn;
      session = username;
      return signedIn as never;
    });

    expect(await login('new@example.com', 'right')).toEqual({ success: true });
    expect(getUserContext()?.email).toBe('new@example.com');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('does not let a wrong password in on the old session', async () => {
    jest.mocked(signIn).mockImplementation(async () => {
      throw session ? alreadySignedIn : new Error('Incorrect username or password.');
    });

    expect(await login('old@example.com', 'wrong')).toEqual({
      success: false,
      message: 'Incorrect username or password.',
    });
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(signIn).toHaveBeenCalledTimes(2);
  });
});
