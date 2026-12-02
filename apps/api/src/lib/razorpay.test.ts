import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyHmacSha256 } from './razorpay.js';

describe('verifyHmacSha256', () => {
  it('accepts a valid Razorpay webhook signature', async () => {
    const secret = 'test_webhook_secret';
    const payload = JSON.stringify({ event: 'payment.captured', amount: 250000 });
    const sig = createHmac('sha256', secret).update(payload).digest('hex');

    const ok = await verifyHmacSha256(secret, payload, sig);
    assert.equal(ok, true);
  });

  it('rejects a tampered payload or invalid signature', async () => {
    const secret = 'test_webhook_secret';
    const payload = JSON.stringify({ event: 'payment.captured', amount: 250000 });
    const sig = createHmac('sha256', secret).update(payload).digest('hex');

    const tampered = await verifyHmacSha256(secret, payload + ' ', sig);
    assert.equal(tampered, false);

    const empty = await verifyHmacSha256(secret, payload, '');
    assert.equal(empty, false);
  });
});
