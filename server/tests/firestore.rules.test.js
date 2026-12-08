import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rules = fs.readFileSync(path.resolve(__dirname, '../../firestore.rules'), 'utf8');

let testEnv;

beforeAll(async () => {
  const hostPort = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [host, portStr] = hostPort.split(':');
  testEnv = await initializeTestEnvironment({
    projectId: 'logaml-rules-test',
    firestore: {
      host,
      port: Number(portStr),
      rules,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();

    await setDoc(doc(adminDb, 'services/website-development'), {
      title: 'Website Development',
      isActive: true,
      sortOrder: 1,
    });

    await setDoc(doc(adminDb, 'users/cust1'), {
      name: 'Customer One',
      email: 'cust1@example.com',
      role: 'customer',
      referralCode: 'LMLCUST1',
      isActive: true,
    });

    await setDoc(doc(adminDb, 'users/cust2'), {
      name: 'Customer Two',
      email: 'cust2@example.com',
      role: 'customer',
      referralCode: 'LMLCUST2',
      isActive: true,
    });

    await setDoc(doc(adminDb, 'orders/ORD-1'), {
      userId: 'cust1',
      totalPaise: 599900,
      status: 'paid',
    });

    await setDoc(doc(adminDb, 'projects/PRJ-1'), {
      orderCode: 'ORD-1',
      customerId: 'cust1',
      developerId: 'dev1',
      stage: 'development_started',
      progress: 50,
      members: ['cust1', 'dev1'],
    });

    await setDoc(doc(adminDb, 'projects/PRJ-DONE'), {
      orderCode: 'ORD-2',
      customerId: 'cust1',
      developerId: 'dev1',
      stage: 'completed',
      progress: 100,
      members: ['cust1', 'dev1'],
    });

    await setDoc(doc(adminDb, 'notifications/notif1'), {
      userId: 'cust1',
      title: 'Update',
      isRead: false,
    });
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe('Firestore Security Rules', () => {
  it('allows public reads on services but denies public writes', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'services/website-development')));
    await assertFails(
      setDoc(doc(anonDb, 'services/fake'), { title: 'Hack' })
    );
  });

  it('prevents a customer from reading another customer order or project', async () => {
    const cust2Db = testEnv
      .authenticatedContext('cust2', { role: 'customer' })
      .firestore();

    await assertFails(getDoc(doc(cust2Db, 'orders/ORD-1')));
    await assertFails(getDoc(doc(cust2Db, 'projects/PRJ-1')));

    const cust1Db = testEnv
      .authenticatedContext('cust1', { role: 'customer' })
      .firestore();

    await assertSucceeds(getDoc(doc(cust1Db, 'orders/ORD-1')));
    await assertSucceeds(getDoc(doc(cust1Db, 'projects/PRJ-1')));
  });

  it('prevents a customer from changing their own role or referralCode', async () => {
    const cust1Db = testEnv
      .authenticatedContext('cust1', { role: 'customer' })
      .firestore();

    await assertFails(updateDoc(doc(cust1Db, 'users/cust1'), { role: 'admin' }));
    await assertFails(updateDoc(doc(cust1Db, 'users/cust1'), { referralCode: 'HACK' }));
    await assertSucceeds(updateDoc(doc(cust1Db, 'users/cust1'), { name: 'Updated Name' }));
  });

  it('blocks direct client writes to bookings, slots, and orders', async () => {
    const cust1Db = testEnv
      .authenticatedContext('cust1', { role: 'customer' })
      .firestore();

    await assertFails(setDoc(doc(cust1Db, 'bookings/LML-TEST'), { userId: 'cust1' }));
    await assertFails(setDoc(doc(cust1Db, 'slots/20261210-1000'), { bookingId: 'LML-TEST' }));
    await assertFails(setDoc(doc(cust1Db, 'orders/ORD-FAKE'), { userId: 'cust1' }));
  });

  it('allows assigned developer to update stage/progress only, not customerId', async () => {
    const devDb = testEnv
      .authenticatedContext('dev1', { role: 'developer' })
      .firestore();

    await assertSucceeds(
      updateDoc(doc(devDb, 'projects/PRJ-1'), { stage: 'testing', progress: 80 })
    );
    await assertFails(
      updateDoc(doc(devDb, 'projects/PRJ-1'), { customerId: 'cust2' })
    );
  });

  it('allows review creation only on own completed project', async () => {
    const cust1Db = testEnv
      .authenticatedContext('cust1', { role: 'customer' })
      .firestore();

    await assertFails(
      setDoc(doc(cust1Db, 'reviews/rev-incomplete'), {
        userId: 'cust1',
        projectId: 'PRJ-1',
        rating: 5,
        comment: 'Great!',
        isApproved: false,
      })
    );

    await assertSucceeds(
      setDoc(doc(cust1Db, 'reviews/rev-done'), {
        userId: 'cust1',
        projectId: 'PRJ-DONE',
        rating: 5,
        comment: 'Delivered on time with clean code!',
        isApproved: false,
      })
    );
  });

  it('allows owner to mark notification isRead only', async () => {
    const cust1Db = testEnv
      .authenticatedContext('cust1', { role: 'customer' })
      .firestore();

    await assertSucceeds(updateDoc(doc(cust1Db, 'notifications/notif1'), { isRead: true }));
    await assertFails(
      updateDoc(doc(cust1Db, 'notifications/notif1'), { title: 'Tampered' })
    );
  });
});
