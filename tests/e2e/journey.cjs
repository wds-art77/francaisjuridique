/* eslint-disable @typescript-eslint/no-require-imports */
// Manual end-to-end journey against a local Supabase. Not part of CI yet.
// Prerequisites: `npx supabase start`, a teacher account created as in
// docs/setup.md (teacher@example.test), and the app running on :3000 with
// AI_ENABLED=true AI_PROVIDER=fake AI_DAILY_TURNS=2 and the local Supabase keys.
// Run: node tests/e2e/journey.cjs
const { chromium } = require('playwright');
const B = 'http://localhost:3000', MAIL = 'http://127.0.0.1:54324';
const out = [];
const ok = (name, cond, extra = '') => { out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : '')); };
async function mailCount(to) { const r = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent('to:' + to)}`)).json(); return r.messages.length; }
async function latestLink(to) {
  for (let i = 0; i < 20; i++) {
    const r = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent('to:' + to)}`)).json();
    if (r.messages.length) {
      const m = await (await fetch(`${MAIL}/api/v1/message/${r.messages[0].ID}`)).json();
      const link = (m.HTML.match(/href="([^"]+)"/) || [])[1];
      await fetch(`${MAIL}/api/v1/messages`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ IDs: r.messages.map(x => x.ID) }) });
      return link.replace(/&amp;/g, '&');
    }
    await new Promise(r => setTimeout(r, 500));
  }
  return null;
}
async function login(page, email) {
  await page.goto(B + '/connexion');
  await page.getByLabel('E-mailadres').fill(email);
  await page.getByRole('button', { name: 'Stuur mij een aanmeldlink' }).click();
  await page.waitForURL(/etat=envoye/);
  const link = await latestLink(email);
  if (!link) return false;
  await page.goto(link);
  return true;
}
(async () => {
  const browser = await chromium.launch();
  // 1. uninvited address: same message, no e-mail
  const anon = await (await browser.newContext()).newPage();
  await anon.goto(B + '/connexion');
  await anon.getByLabel('E-mailadres').fill('stranger@example.test');
  await anon.getByRole('button', { name: 'Stuur mij een aanmeldlink' }).click();
  await anon.waitForURL(/etat=envoye/);
  await new Promise(r => setTimeout(r, 1500));
  ok('uninvited address gets the neutral message and no e-mail', (await mailCount('stranger@example.test')) === 0);
  await anon.goto(B + '/dashboard'); ok('anonymous /dashboard redirects to login', anon.url().includes('/connexion'));

  // 2. teacher signs in by link
  const tctx = await browser.newContext(); const teacher = await tctx.newPage();
  ok('teacher receives a link', await login(teacher, 'teacher@example.test'));
  await teacher.waitForURL(/\/dashboard/, { timeout: 15000 }).catch(() => {});
  ok('teacher lands on dashboard', teacher.url().endsWith('/dashboard'), teacher.url());
  ok('dashboard shows role docent', await teacher.getByText('(docent)').count() === 1);

  // 3. invite a student
  await teacher.goto(B + '/enseignant');
  await teacher.getByLabel('E-mailadres').fill('student@example.test');
  await teacher.getByRole('button', { name: 'Toegang geven' }).click();
  await teacher.waitForURL(/etat=invite/);
  ok('student appears in member list', await teacher.getByRole('cell', { name: 'student@example.test' }).count() === 1);

  // 4. student signs in, cannot reach teacher area
  const sctx = await browser.newContext(); const student = await sctx.newPage();
  ok('student receives a link', await login(student, 'student@example.test'));
  await student.waitForURL(/\/dashboard/, { timeout: 15000 }).catch(() => {});
  ok('student lands on dashboard', student.url().endsWith('/dashboard'), student.url());
  await student.goto(B + '/enseignant'); ok('student is sent away from /enseignant', student.url().endsWith('/dashboard'), student.url());
  // 5. tutor with fake provider, daily limit 2
  await student.goto(B + '/tuteur');
  for (let i = 1; i <= 2; i++) {
    await student.getByLabel('Jouw bericht').fill('Que veut dire « arrêt » ? ' + i);
    await student.getByRole('button', { name: 'Verstuur' }).click();
    await student.getByText('Réponse simulée').nth(i - 1).waitFor({ timeout: 15000 });
  }
  ok('two tutor turns answered', await student.getByText('Réponse simulée').count() === 2);
  ok('turns left shows 0', await student.getByText('Resterende beurten vandaag: 0').count() === 1);
  await student.getByLabel('Jouw bericht').fill('encore');
  await student.getByRole('button', { name: 'Verstuur' }).click();
  await student.getByRole('alert').filter({ hasText: 'daglimiet' }).waitFor({ timeout: 15000 }).catch(() => {});
  ok('third turn refused with the daily-limit message', await student.getByRole('alert').filter({ hasText: 'daglimiet' }).count() === 1);

  // 6. teacher sees totals only, then revokes
  await teacher.goto(B + '/enseignant');
  const turnsText = await teacher.locator('dt', { hasText: 'Beurten' }).locator('xpath=following-sibling::dd').innerText();
  ok('teacher sees 2 turns in totals', turnsText.trim() === '2', turnsText);
  await teacher.getByRole('button', { name: 'Toegang intrekken' }).click();
  await teacher.waitForURL(/etat=revoque/);
  await student.goto(B + '/dashboard'); ok('revoked student loses access at the next request', student.url().includes('/connexion'), student.url());
  const res = await student.request.post(B + '/api/tutor', { headers: { Origin: B, 'Content-Type': 'application/json' }, data: { mode: 'hint', message: 'x' } });
  ok('revoked student cannot call the tutor API', res.status() === 401, 'status ' + res.status());

  // 7. logout
  await teacher.getByRole('button', { name: 'Afmelden' }).click(); await teacher.waitForLoadState();
  await teacher.goto(B + '/enseignant'); ok('after logout the teacher area redirects to login', teacher.url().includes('/connexion'));
  console.log(out.join('\n')); await browser.close();
})().catch(e => { console.log(out.join('\n')); console.error(e); process.exit(1); });
