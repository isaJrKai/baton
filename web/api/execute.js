import { timingSafeEqual } from "node:crypto";
import { Sandbox } from "@vercel/sandbox";

export const config = { maxDuration: 60 };

const REPO = "https://github.com/isaJrKai/warrantline.git";
const MAX_COMMAND_LENGTH = 2000;
const MAX_OUTPUT_LENGTH = 12000;

function send(res, status, payload) {
  res.status(status).setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(payload));
}

function sameSecret(candidate, expected) {
  if (typeof candidate !== "string" || !expected) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function validBranch(value) {
  return typeof value === "string"
    && value.length > 0 && value.length <= 100
    && /^[A-Za-z0-9._/-]+$/.test(value)
    && !value.startsWith("-") && !value.includes("..")
    && !value.startsWith("/") && !value.endsWith("/");
}

function clip(value) {
  return String(value ?? "").slice(0, MAX_OUTPUT_LENGTH);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("allow", "POST");
    return send(res, 405, { error: "Use POST." });
  }

  const expected = process.env.WARRANTLINE_CONSOLE_TOKEN;
  if (!expected) return send(res, 503, { error: "Private console is not configured yet." });

  const authorization = req.headers.authorization || "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!sameSecret(supplied, expected)) return send(res, 401, { error: "Access denied." });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return send(res, 400, { error: "Invalid JSON." }); }
  }

  const command = typeof body?.command === "string" ? body.command.trim() : "";
  const branch = body?.branch;
  if (!command || command.length > MAX_COMMAND_LENGTH || command.includes("\u0000")) {
    return send(res, 400, { error: "Command must be between 1 and 2,000 characters." });
  }
  if (/\bsudo\b/.test(command)) return send(res, 400, { error: "sudo is disabled in the repair sandbox." });
  if (!validBranch(branch)) return send(res, 400, { error: "Enter a valid Git branch name." });

  let sandbox;
  try {
    sandbox = await Sandbox.create({
      source: { type: "git", url: REPO, depth: 1, revision: branch },
      persistent: false,
      timeout: 58_000,
      resources: { vcpus: 1 },
      networkPolicy: { allow: { "registry.npmjs.org": [] } },
    });

    const install = await sandbox.runCommand({
      cmd: "timeout",
      args: ["28s", "npm", "ci", "--no-audit", "--no-fund"],
      cwd: "/vercel/sandbox",
    });
    const setupOutput = clip((await install.stdout()) + (await install.stderr()));
    if (install.exitCode !== 0) {
      return send(res, 200, {
        exitCode: install.exitCode,
        setupOutput: "Dependency setup failed (exit " + install.exitCode + ").\n" + setupOutput,
        stdout: "",
        stderr: "",
        gitStatus: "",
        diff: "",
      });
    }

    // Install dependencies while the registry is reachable, then cut off all
    // outbound network before executing the submitted shell command.
    await sandbox.update({ networkPolicy: "deny-all" });

    const result = await sandbox.runCommand({
      cmd: "bash",
      args: [
        "-lc",
        "ulimit -u 64 || true; ulimit -f 20000 || true; ulimit -t 20 || true; exec timeout 22s bash -lc \"$1\"",
        "wrrntline-runner",
        command,
      ],
      cwd: "/vercel/sandbox",
    });
    const stdout = clip(await result.stdout());
    const stderr = clip(await result.stderr());

    // Include new source files in the review diff, but never surface common
    // secret/key files created by a submitted command.
    try {
      await sandbox.runCommand({
        cmd: "git",
        args: [
          "add", "-N", "--", ".",
          ":(exclude).env", ":(exclude).env.*",
          ":(exclude)**/.env", ":(exclude)**/.env.*",
          ":(exclude)**/*.pem", ":(exclude)**/*.key",
        ],
        cwd: "/vercel/sandbox",
      });
    } catch { /* tracked-file diff is still available */ }

    const statusResult = await sandbox.runCommand({
      cmd: "git",
      args: ["status", "--short", "--untracked-files=all"],
      cwd: "/vercel/sandbox",
    });
    const gitStatus = clip(await statusResult.stdout());

    const diffResult = await sandbox.runCommand({
      cmd: "git",
      args: ["diff", "--no-ext-diff", "--", ".", ":(exclude)**/.env*", ":(exclude)**/*.pem", ":(exclude)**/*.key"],
      cwd: "/vercel/sandbox",
    });
    const diff = clip(await diffResult.stdout());

    return send(res, 200, {
      exitCode: result.exitCode,
      setupOutput: "Dependencies installed. Network disabled for command execution.",
      stdout,
      stderr,
      gitStatus,
      diff,
    });
  } catch (error) {
    return send(res, 500, {
      error: "Sandbox execution failed: " + String(error?.message || error).slice(0, 500),
    });
  } finally {
    if (sandbox) {
      try { await sandbox.stop(); } catch { /* best-effort cleanup */ }
    }
  }
}
