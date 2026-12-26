import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(
  fs.existsSync('firestore.rules') ? 'firestore.rules' : 'DRAFT_firestore.rules',
  'utf8'
);

test('Dirty Dozen #1 & #2: Default-deny safety net and strict PII isolation on /users', () => {
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow get: if isOwner\(userId\) && isValidId\(userId\);/);
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);
});

test('Dirty Dozen #3: Standard writes require email_verified == true', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /allow create: if isVerifiedOwner\(userId\)/);
});

test('Dirty Dozen #4, #5, #6: Strict key allowlists, owner UID matching, and path ID validation', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /data\.ownerId == request\.auth\.uid/);
  assert.match(rulesText, /isValidId\(orderId\)/);
  assert.match(rulesText, /isValidId\(depositId\)/);
  assert.match(rulesText, /isValidId\(ticketId\)/);
});

test('Dirty Dozen #7, #8, #9: Server timestamps, immutable fields, and terminal state locking', () => {
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /!\(existing\(\)\.status in \['Completed', 'Canceled'\]\)/);
  assert.match(rulesText, /existing\(\)\.status != 'Resolved'/);
});

test('Dirty Dozen #10, #11, #12: Validation helpers on updates, max string lengths, and Master Gate parent existence', () => {
  assert.match(rulesText, /allow update: if isVerifiedOwner\(userId\)[\s\S]*isValidSmmOrder\(incoming\(\), userId\)/);
  assert.match(rulesText, /data\.message\.size\(\) <= 2000/);
  assert.match(rulesText, /parentUserExists\(userId\)/);
  assert.match(rulesText, /allow list: if isOwner\(userId\) && resource\.data\.ownerId == request\.auth\.uid;/);
});
