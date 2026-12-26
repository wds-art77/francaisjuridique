import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

// Applies the real migration files to an in-process Postgres and exercises the
// policies as the roles Supabase uses. Not a mock of the policies themselves.

const A = "00000000-0000-0000-0000-00000000000a"; // student, cohort 1
const B = "00000000-0000-0000-0000-00000000000b"; // student, cohort 1
const T = "00000000-0000-0000-0000-00000000000c"; // teacher, cohort 1
const X = "00000000-0000-0000-0000-00000000000d"; // student, cohort 2
const R = "00000000-0000-0000-0000-00000000000e"; // revoked teacher, cohort 1

let db: PGlite;
let cohort1: string;
let cohort2: string;

async function as<T>(role: "anon" | "authenticated" | "service_role", sub: string | null, sql: string) {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(sub ? { sub } : {}),
    ]);
    const result = await db.query<T>(sql);
    await db.exec("commit");
    return result;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync("tests/helpers/auth-shim.sql", "utf8"));
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await db.exec(`insert into public.cohorts (name) values ('Other')`);
  const cohorts = await db.query<{ id: string; name: string }>("select id, name from public.cohorts");
  cohort1 = cohorts.rows.find((c) => c.name === "Pilot")!.id;
  cohort2 = cohorts.rows.find((c) => c.name === "Other")!.id;
  for (const [id, email] of [[A, "a"], [B, "b"], [T, "t"], [X, "x"], [R, "r"]]) {
    await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${email}@example.test`]);
    await db.query("insert into public.profiles (user_id) values ($1)", [id]);
  }
  const member = (u: string, c: string, role: string, revoked = false) =>
    db.query(
      "insert into public.memberships (user_id, cohort_id, role, invited_email, revoked_at) values ($1,$2,$3,$4,$5)",
      [u, c, role, "x@example.test", revoked ? new Date().toISOString() : null],
    );
  await member(A, cohort1, "student");
  await member(B, cohort1, "student");
  await member(T, cohort1, "teacher");
  await member(X, cohort2, "student");
  await member(R, cohort1, "teacher", true);
  for (const u of [A, B, X]) {
    await db.query(
      "insert into public.usage_events (user_id, model, status, cost_micro_eur) values ($1,'m','settled',1000)",
      [u],
    );
  }
});

describe("anonymous visitors", () => {
  it.each(["cohorts", "profiles", "memberships", "usage_events", "audit_events"])(
    "cannot read %s",
    async (table) => {
      await expect(as("anon", null, `select * from public.${table}`)).rejects.toThrow(/permission denied/);
    },
  );
});

describe("students", () => {
  it("see only their own profile, membership and usage", async () => {
    expect((await as("authenticated", A, "select user_id from public.profiles")).rows).toEqual([{ user_id: A }]);
    expect((await as("authenticated", A, "select user_id from public.memberships")).rows).toEqual([{ user_id: A }]);
    expect((await as("authenticated", A, "select user_id from public.usage_events")).rows).toEqual([{ user_id: A }]);
  });

  it("see only their own cohort", async () => {
    const rows = (await as<{ id: string }>("authenticated", A, "select id from public.cohorts")).rows;
    expect(rows).toEqual([{ id: cohort1 }]);
  });

  it("cannot change their role or grant themselves a membership", async () => {
    await expect(
      as("authenticated", A, `update public.memberships set role = 'teacher' where user_id = '${A}'`),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", A, `insert into public.memberships (user_id, cohort_id, role, invited_email) values ('${A}', '${cohort2}', 'teacher', 'a')`),
    ).rejects.toThrow(/permission denied/);
  });

  it("cannot write usage rows or call the budget functions", async () => {
    await expect(
      as("authenticated", A, `insert into public.usage_events (user_id, model, cost_micro_eur) values ('${A}', 'm', 0)`),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", A, `select * from public.reserve_tutor_turn('${A}', 'm', 1, 10, 1000000)`),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", A, `select public.settle_tutor_turn(gen_random_uuid(), 'settled', 0, 0, 0)`),
    ).rejects.toThrow(/permission denied/);
  });

  it("cannot edit another student's profile and cannot read audit events or cohort totals", async () => {
    const res = await as("authenticated", A, `update public.profiles set locale = 'fr-BE' where user_id = '${B}'`);
    expect(res.affectedRows).toBe(0);
    await expect(as("authenticated", A, "select * from public.audit_events")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", A, "select * from public.usage_summary_month()")).rejects.toThrow(/not authorised/);
  });

  it("can change their own interface language", async () => {
    const res = await as("authenticated", A, `update public.profiles set locale = 'fr-BE' where user_id = '${A}'`);
    expect(res.affectedRows).toBe(1);
  });
});

describe("teachers", () => {
  it("see the members of their own cohort only", async () => {
    const rows = (await as<{ user_id: string }>("authenticated", T, "select user_id from public.memberships")).rows;
    expect(rows.map((r) => r.user_id).sort()).toEqual([A, B, T, R].sort());
  });

  it("cannot read individual usage rows, only totals", async () => {
    expect((await as("authenticated", T, "select * from public.usage_events")).rows).toEqual([]);
    const totals = (await as<{ turns: number }>("authenticated", T, "select * from public.usage_summary_month()")).rows;
    expect(Number(totals[0]!.turns)).toBe(3);
  });

  it("lose staff access once revoked", async () => {
    const rows = (await as<{ user_id: string }>("authenticated", R, "select user_id from public.memberships")).rows;
    expect(rows).toEqual([{ user_id: R }]);
    await expect(as("authenticated", R, "select * from public.usage_summary_month()")).rejects.toThrow(/not authorised/);
  });
});

describe("budget reservation (server role)", () => {
  type Row = { event_id: string | null; outcome: string; turns_used: number };
  const reserve = (user: string, estimate: number, daily: number, cap: number) =>
    as<Row>("service_role", null, `select * from public.reserve_tutor_turn('${user}', 'm', ${estimate}, ${daily}, ${cap})`);

  it("enforces the daily turn limit per student", async () => {
    // B already has one settled turn today from the seed.
    expect((await reserve(B, 10, 2, 10_000_000)).rows[0]!.outcome).toBe("ok");
    expect((await reserve(B, 10, 2, 10_000_000)).rows[0]!.outcome).toBe("daily_limit");
  });

  it("enforces the monthly cap across all students, counting reservations", async () => {
    const spent = Number(
      (await db.query<{ s: string }>("select coalesce(sum(cost_micro_eur),0) s from public.usage_events")).rows[0]!.s,
    );
    const cap = spent + 500;
    expect((await reserve(X, 400, 100, cap)).rows[0]!.outcome).toBe("ok");
    expect((await reserve(A, 400, 100, cap)).rows[0]!.outcome).toBe("monthly_cap");
  });

  it("settles a reservation once and ignores a second settlement", async () => {
    const event = (await reserve(A, 300, 100, 100_000_000)).rows[0]!.event_id!;
    await as("service_role", null, `select public.settle_tutor_turn('${event}', 'settled', 120, 40, 77)`);
    await as("service_role", null, `select public.settle_tutor_turn('${event}', 'settled', 999, 999, 99999)`);
    const row = (await db.query<{ cost_micro_eur: string; input_tokens: number }>(
      "select cost_micro_eur, input_tokens from public.usage_events where id = $1", [event])).rows[0]!;
    expect(Number(row.cost_micro_eur)).toBe(77);
    expect(row.input_tokens).toBe(120);
  });

  it("does not count failed calls against the daily limit", async () => {
    const before = (await reserve(X, 1, 100, 100_000_000)).rows[0]!;
    await as("service_role", null, `select public.settle_tutor_turn('${before.event_id}', 'failed', 0, 0, 0)`);
    const after = (await reserve(X, 1, 100, 100_000_000)).rows[0]!;
    expect(after.turns_used).toBe(before.turns_used);
  });
});
