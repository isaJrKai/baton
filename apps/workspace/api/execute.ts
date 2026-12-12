import { timingSafeEqual } from "node:crypto";
import { Sandbox } from "@vercel/sandbox";
type RunnerOperationId =
  | "checks.typecheck"
  | "checks.lint"
  | "checks.network"
  | "checks.architecture"
  | "checks.cycles"
  | "tests.language";

type RunnerBranch = "main" | "feat/guided-workspace-angular";

interface RunnerRequest {
  operation: RunnerOperationId;
  branch: RunnerBranch;
}

const APPROVED_OPERATIONS = new Set<RunnerOperationId>([
  "checks.typecheck",
  "checks.lint",
  "checks.network",
  "checks.architecture",
  "checks.cycles",
  "tests.language",
]);

const APPROVED_BRANCHES = new Set<RunnerBranch>([
  "main",
  "feat/guided-workspace-angular",
]);

function parseRunnerRequest(value: unknown): RunnerRequest | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  if (keys.length !== 2 || keys[0] !== "branch" || keys[1] !== "operation") return null;
  if (typeof record.operation !== "string" || !APPROVED_OPERATIONS.has(record.operation as RunnerOperationId)) return null;
  if (typeof record.branch !== "string" || !APPROVED_BRANCHES.has(record.branch as RunnerBranch)) return null;
  return {
    operation: record.operation as RunnerOperationId,
    branch: record.branch as RunnerBranch,
  };
}

export const config = { maxDuration: 60 };

const REPOSITORY = "https://github.com/isaJrKai/warrantline";
const MAX_OUTPUT_LENGTH = 12_000;

const APPROVED_COMMANDS: Record<RunnerOperationId, { cmd: string; args: string[] }> = {
  "checks.typecheck": { cmd: "npm", args: ["run", "typecheck"] },
  "checks.lint": { cmd: "npm", args: ["run", "lint"] },
  "checks.network": { cmd: "npm", args: ["run", "guard:network"] },
  "checks.architecture": { cmd: "npm", args: ["run", "guard:architecture"] },
  "checks.cycles": { cmd: "npm", args: ["run", "guard:cycles"] },
  "tests.language": { cmd: "npx", args: ["vitest", "run", "test/unit/lang"] },
};

function send(res: any, status: number, payload: unknown): void {
  res.status(status).setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("x-content-type-options", "nosniff");
  res.end(JSON.stringify(payload));
}

function sameSecret(candidate: string, expected: string): boolean {
  if (!candidate || !expected) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function clip(value: unknown): string {
  return String(value ?? "").slice(0, MAX_OUTPUT_LENGTH);
}

export default async function handler(req: any, res: any): Promise<void> {
  if (req.method !== "POST") {
    res.setHeader("allow", "POST");
    send(res, 405, { error: "Use POST." });
    return;
  }

  const expected = process.env.WARRANTLINE_CONSOLE_TOKEN;
  if (!expected) {
    send(res, 503, { error: "Private developer checks are not configured on this deployment." });
    return;
  }

  const authorization = typeof req.headers.authorization === "string"
    ? req.headers.authorization
    : "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!sameSecret(supplied, expected)) {
    send(res, 401, { error: "Access denied." });
    return;
  }

  const contentLength = Number(req.headers["content-length"] ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 2048) {
    send(res, 413, { error: "Request is too large." });
    return;
  }

  let body: unknown = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch {
      send(res, 400, { error: "Invalid JSON." });
      return;
    }
  }

  const parsed = parseRunnerRequest(body);
  if (!parsed) {
    send(res, 400, {
      error: "Choose an approved operation and an available branch. Unknown fields and custom commands are rejected.",
    });
    return;
  }

  const { operation, branch } = parsed;
  const approvedCommand = APPROVED_COMMANDS[operation];
  let sandbox: Sandbox | undefined;
  let setupOutput = "";
  let stdout = "";
  let stderr = "";
  let exitCode = 1;
  let networkDisabled = false;
  let sandboxDisposed = false;
  let status = 200;

  try {
    const activeSandbox = await Sandbox.create({
      source: { type: "git", url: REPOSITORY, depth: 1, revision: branch },
      persistent: false,
      timeout: 55_000,
      networkPolicy: { allow: { "registry.npmjs.org": [] } },
    });
    sandbox = activeSandbox;

    const install = await activeSandbox.runCommand({
      cmd: "timeout",
      args: ["25s", "npm", "ci", "--no-audit", "--no-fund"],
      cwd: "/vercel/sandbox",
    });
    setupOutput = clip((await install.stdout()) + (await install.stderr()));

    if (install.exitCode !== 0) {
      exitCode = Number.isInteger(install.exitCode) ? install.exitCode : 1;
      stderr = "Dependency installation failed. The approved check was not run.";
    } else {
      await activeSandbox.update({ networkPolicy: "deny-all" });
      networkDisabled = true;

      // The command and arguments come only from APPROVED_COMMANDS. The request
      // schema does not accept a command, script, shell fragment or custom argv.
      const result = await activeSandbox.runCommand({
        cmd: "timeout",
        args: ["18s", approvedCommand.cmd, ...approvedCommand.args],
        cwd: "/vercel/sandbox",
      });
      stdout = clip(await result.stdout());
      stderr = clip(await result.stderr());
      exitCode = Number.isInteger(result.exitCode) ? result.exitCode : 1;
    }
  } catch {
    status = 500;
    stderr = "The disposable sandbox could not complete the approved check.";
  } finally {
    if (sandbox) {
      try {
        await sandbox.update({ networkPolicy: "deny-all" });
        networkDisabled = true;
      } catch { /* cleanup continues; never claim the network is disabled */ }

      try {
        await sandbox.stop();
        sandboxDisposed = true;
      } catch {
        sandboxDisposed = false;
      }
    }
  }

  send(res, status, {
    operation,
    branch,
    exitCode,
    setupOutput,
    stdout,
    stderr,
    networkDisabled,
    sandboxDisposed,
    completedAt: new Date().toISOString(),
  });
}
