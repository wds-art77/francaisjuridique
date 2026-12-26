# Setting up accounts and the AI tutor

Until these steps are done the site runs as the public prototype: no login, no AI.
Never paste a key into a chat, an issue or this repository.

## 1. Supabase project (accounts and database)

1. Create a project at supabase.com in an EU region (for example Frankfurt).
2. Open the SQL editor, paste the whole of
   `supabase/migrations/20261226000000_init.sql` and run it once.
3. Authentication settings:
   - turn **off** "Allow new users to sign up";
   - Site URL: `https://www.francaisjuridique.be`;
   - Redirect URLs: add `https://www.francaisjuridique.be/auth/confirm`.
4. Recommended: in the e-mail template "Magic Link", set the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
   With the default template the link only works in the browser that requested it.
5. Create your own account: Authentication, Users, Add user (your e-mail,
   auto-confirm). Then run in the SQL editor, with your address:

   ```sql
   insert into public.memberships (user_id, cohort_id, role, invited_email)
   select u.id, (select id from public.cohorts order by created_at limit 1), 'teacher', u.email
   from auth.users u where u.email = 'you@example.com';
   ```

Supabase's built-in e-mail sender is rate-limited and meant for testing. It is
enough for a handful of test accounts; a real cohort needs your own SMTP sender.

## 2. Vercel environment variables (Production)

| Variable | Value |
|---|---|
| `APP_BASE_URL` | `https://www.francaisjuridique.be` |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret (service role) key. Mark as sensitive. |

Redeploy. `/api/health` should then report `"accounts": true`, and you can sign in
at `/connexion`. Invite test accounts from `/enseignant`.

## 3. AI tutor (Claude API)

1. Create an API key in the Claude Console and set a monthly spend limit there as
   a second safeguard.
2. Add in Vercel:

| Variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | The key. Mark as sensitive. |
| `AI_PROVIDER` | `anthropic` |
| `AI_TEXT_MODEL` | Model ID, for example `claude-opus-5-6` |
| `AI_PRICE_INPUT_EUR_PER_MTOK` | Input price per million tokens |
| `AI_PRICE_OUTPUT_EUR_PER_MTOK` | Output price per million tokens |
| `AI_MONTHLY_CAP_EUR` | `100` (default) |
| `AI_DAILY_TURNS` | `10` (default) |
| `AI_ENABLED` | `true` |

Take the two prices from the provider's current price list for the chosen model.
The list is in US dollars; convert at the current rate, or enter the dollar
figures unchanged, in which case the cap is effectively in dollars. If either
price is missing the tutor stays off, because spend could not be capped.

To switch the tutor off at once, set `AI_ENABLED=false` and redeploy.

## What the tutor does and does not do

- Conversations are not stored. The usage ledger holds token counts and cost only.
- No sources are approved yet, so the tutor gives language help and says so when a
  legal point would need a source. It returns no citations.
- No scoring, ranking or level estimate.
- The configured provider is the only one called; there is no fallback model.
