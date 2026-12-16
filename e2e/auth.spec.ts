import { expect, test, type Page } from '@playwright/test';
import { mockExternalServices } from './helpers';

const PASSWORD = 'secret-pass-1';
const PHONE = '+234 801 234 5678';

const unique = (tag: string) =>
  `${tag}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;

test.beforeEach(async ({ page }) => {
  await mockExternalServices(page);
});

// Helper functions

async function fillAccount(
  page: Page,
  {
    name,
    email,
    password = PASSWORD,
  }: {
    name: string;
    email: string;
    password?: string;
  }
) {
  await page.getByLabel('Full name', { exact: true }).fill(name);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Phone', { exact: true }).fill(PHONE);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
}

async function signUpRider(
  page: Page,
  email: string,
  name = 'E2E Rider'
) {
  await page.goto('/signup?role=rider');

  await fillAccount(page, { name, email });

  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/customer\/dashboard/);
}

async function signUpDriver(page: Page, email: string) {
  await page.goto('/signup?role=driver');

  await fillAccount(page, {
    name: 'E2E Driver',
    email,
  });

  await page.getByLabel('Make and model').fill('Toyota Corolla');
  await page.getByLabel('Colour').fill('Silver');
  await page.getByLabel('Plate number').fill('ABC-123DE');

  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/driver\/dashboard/);
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out' }).click();

  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('link', { name: 'Sign in' }).first()
  ).toBeVisible();
}

async function signIn(
  page: Page,
  email: string,
  password = PASSWORD
) {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);

  await page.getByRole('button', {
    name: 'Sign in',
    exact: true,
  }).click();
}

// Landing page

test.describe('from the landing page', () => {
  test('"Book a ride" opens sign up with rider selected', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Book a ride' }).first().click();

    await expect(page).toHaveURL(/\/signup\?role=rider/);
    await expect(
      page.getByRole('heading', { name: 'Create your account' })
    ).toBeVisible();

    await expect(
      page.getByRole('radio', { name: /I want to ride/ })
    ).toBeChecked();
  });

  test('"Drive with RideIn" opens sign up with driver selected and asks about the car', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Drive with RideIn' }).first().click();

    await expect(page).toHaveURL(/\/signup\?role=driver/);

    await expect(
      page.getByRole('radio', { name: /I want to drive/ })
    ).toBeChecked();

    await expect(page.getByLabel('Plate number')).toBeVisible();
  });

  test('the header offers sign in', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Sign in' }).first().click();

    await expect(page).toHaveURL(/\/signin/);
    await expect(
      page.getByRole('heading', { name: 'Welcome back' })
    ).toBeVisible();
  });
});

// Sign-up form

test.describe('the sign-up form', () => {
  test('choosing a role changes the fields', async ({ page }) => {
    await page.goto('/signup');

    await expect(page.getByLabel('Plate number')).toBeHidden();

    await page.locator('label', { hasText: 'I want to drive' }).click();

    await expect(page.getByLabel('Plate number')).toBeVisible();

    await page.locator('label', { hasText: 'I want to ride' }).click();

    await expect(page.getByLabel('Plate number')).toBeHidden();
  });

  test('shows what is wrong before creating anything', async ({ page }) => {
    await page.goto('/signup');

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('Enter your full name')).toBeVisible();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByText('Enter a valid phone number')).toBeVisible();
    await expect(page.getByText('Use at least 8 characters')).toBeVisible();

    await expect(page).toHaveURL(/\/signup/);
  });

  test('catches a confirmation that does not match', async ({ page }) => {
    await page.goto('/signup');

    await fillAccount(page, {
      name: 'E2E Rider',
      email: unique('mismatch'),
    });

    await page.getByLabel('Confirm password', { exact: true }).fill('different-pass-9');

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('Passwords do not match')).toBeVisible();
  });

  test('a driver must give their car details', async ({ page }) => {
    await page.goto('/signup?role=driver');

    await fillAccount(page, {
      name: 'E2E Driver',
      email: unique('nocar'),
    });

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(
      page.getByText('Enter your car make and model')
    ).toBeVisible();

    await expect(
      page.getByText('Use a format like ABC-123DE')
    ).toBeVisible();

    await expect(page).toHaveURL(/\/signup/);
  });

  test('the password can be shown and hidden', async ({ page }) => {
    await page.goto('/signup');

    const password = page.getByLabel('Password', { exact: true });

    await expect(password).toHaveAttribute('type', 'password');

    await page.getByRole('button', {
      name: 'Show password',
      exact: true,
    }).click();

    await expect(password).toHaveAttribute('type', 'text');
  });
});

// Account creation

test.describe('creating accounts', () => {
  test('a rider signs up, reaches their dashboard, signs out and signs back in', async ({ page }) => {
    const email = unique('rider');

    await signUpRider(page, email);

    await expect(
      page.getByRole('heading', { name: 'Welcome back, E2E' })
    ).toBeVisible();

    await signOut(page);

    await page.goto('/signin');
    await signIn(page, email);

    await expect(page).toHaveURL(/\/customer\/dashboard/);
  });

  test('a driver signs up with their car and reaches the driver dashboard', async ({ page }) => {
    await page.goto('/signup?role=driver');

    await fillAccount(page, {
      name: 'Bola Ade',
      email: unique('driver'),
    });

    await page.getByLabel('Make and model').fill('Toyota Corolla');
    await page.getByLabel('Colour').fill('Silver');
    await page.getByLabel('Plate number').fill('abc-123de');

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/driver\/dashboard/);

    await expect(
      page.getByRole('heading', { name: 'Hello, Bola' })
    ).toBeVisible();

    await page.goto('/driver/profile');

    await expect(
      page.getByLabel('Make and model')
    ).toHaveValue('Toyota Corolla');

    await expect(
      page.getByLabel('Plate number')
    ).toHaveValue('ABC-123DE');
  });

  test('an email that already has an account is refused, with a way to sign in', async ({ page }) => {
    const email = unique('twice');

    await signUpRider(page, email);
    await signOut(page);

    await page.goto('/signup?role=rider');

    await fillAccount(page, {
      name: 'Someone Else',
      email,
    });

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(
      page.getByText('An account with this email already exists. Sign in instead')
    ).toBeVisible();

    await expect(
      page.getByRole('link', { name: 'Sign in instead' })
    ).toBeVisible();
  });
});

// Sign in

test.describe('signing in', () => {
  test('a wrong password, or an unknown email, gets the same message', async ({ page }) => {
    const email = unique('rider');

    await signUpRider(page, email);
    await signOut(page);

    await page.goto('/signin');

    await signIn(page, email, 'wrong-pass-9');

    await expect(
      page.getByText('Incorrect email or password.', { exact: true })
    ).toBeVisible();

    await page.getByLabel('Email', { exact: true }).fill('nobody@example.com');

    await page.getByRole('button', {
      name: 'Sign in',
      exact: true,
    }).click();

    await expect(
      page.getByText('Incorrect email or password.', { exact: true })
    ).toBeVisible();

    await expect(page).toHaveURL(/\/signin/);
  });

  test('a driver signing in lands on the driver dashboard', async ({ page }) => {
    const email = unique('driver');

    await signUpDriver(page, email);
    await signOut(page);

    await page.goto('/signin');
    await signIn(page, email);

    await expect(page).toHaveURL(/\/driver\/dashboard/);
  });

  test('someone already signed in is sent past the sign-in page', async ({ page }) => {
    await signUpRider(page, unique('rider'));

    await page.goto('/signin');

    await expect(page).toHaveURL(/\/customer\/dashboard/);
  });
});

// Access control

test.describe('access control', () => {
  test('a protected page sends a visitor to sign in, then brings them back', async ({ page }) => {
    const email = unique('rider');

    await signUpRider(page, email);
    await signOut(page);

    await page.goto('/customer/rides');

    await expect(
      page
    ).toHaveURL(/\/signin\?next=%2Fcustomer%2Frides/);

    await signIn(page, email);

    await expect(page).toHaveURL(/\/customer\/rides/);

    await expect(
      page.getByRole('heading', { name: 'My rides' })
    ).toBeVisible();
  });

  test('a rider cannot open the driver area', async ({ page }) => {
    await signUpRider(page, unique('rider'));

    await page.goto('/driver/earnings');

    await expect(page).toHaveURL(/\/customer\/dashboard/);
  });

  test('a driver cannot open the rider area', async ({ page }) => {
    await signUpDriver(page, unique('driver'));

    await page.goto('/customer/book');

    await expect(page).toHaveURL(/\/driver\/dashboard/);
  });

  test('a sign-in link cannot be used to bounce someone to another site or another role’s pages', async ({ page }) => {
    const email = unique('rider');

    await signUpRider(page, email);
    await signOut(page);

    await page.goto('/signin?next=https%3A%2F%2Fevil.example%2F');

    await signIn(page, email);

    await expect(page).toHaveURL(/\/customer\/dashboard/);
  });

  test('signing out ends the session', async ({ page }) => {
    await signUpRider(page, unique('rider'));
    await signOut(page);

    await page.goto('/customer/dashboard');

    await expect(page).toHaveURL(/\/signin/);
  });

  test('"Book a ride" adapts once a rider is signed in', async ({ page }) => {
    await signUpRider(page, unique('rider'));

    await page.goto('/');

    await expect(
      page.getByRole('link', { name: 'Book a ride' }).first()
    ).toHaveAttribute('href', '/customer/book');

    await expect(
      page.getByRole('link', { name: 'Dashboard' }).first()
    ).toBeVisible();
  });
});

// Account data isolation

test.describe('each account keeps its own data', () => {
  test('one rider’s saved places are not visible to another', async ({ page }) => {
    await signUpRider(page, unique('first'), 'First Rider');

    await page.goto('/customer/places');

    await page.getByLabel('Address', { exact: true }).fill('Ikeja');

    await page.getByRole('option', { name: /Ikeja/ }).first().click();

    await page.getByRole('button', { name: 'Save place' }).click();

    await expect(
      page.getByText('Ikeja, Lagos', { exact: false }).first()
    ).toBeVisible();

    await signOut(page);

    await signUpRider(page, unique('second'), 'Second Rider');

    await page.goto('/customer/places');

    await expect(
      page.getByText('No saved places yet')
    ).toBeVisible();
  });
});
